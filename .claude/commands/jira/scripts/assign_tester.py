#!/usr/bin/env python3
"""Auto-assign GitHub PR and Jira ticket to tester with fewest open PRs."""
import os
import sys
import json
import argparse
import ssl
import subprocess
import urllib.request
import urllib.parse
import base64
import re


# --- Tester configuration ---
TESTERS = [
    {"github": "nhirowboat", "jira": "Nhi Nguyen"},
    {"github": "MyDuyen158", "jira": "My Duyen"},
    {"github": "HuongLyRowboat", "jira": "Huong Ly"},
]

# Aliases for --assign flag (case-insensitive)
ASSIGN_ALIASES = {
    "nhi": "nhirowboat",
    "duyen": "myduyen158",
    "ly": "huonglyrowboat",
}

# --- Jira configuration (same as jira plugin) ---
SITE_URL = "https://corjl-software.atlassian.net"
CLOUD_ID = "81a2d86b-7b25-4741-b62f-24d42973a6df"
BASE_URL = f"https://api.atlassian.com/ex/jira/{CLOUD_ID}"

SSL_CONTEXT = ssl.create_default_context()
SSL_CONTEXT.check_hostname = False
SSL_CONTEXT.verify_mode = ssl.CERT_NONE


def get_api_token():
    token = os.environ.get("JIRA_API_TOKEN")
    if token:
        return token
    try:
        result = subprocess.run(
            ["op", "read", "op://Personal/MCP/jira_api_token", "--account", "corjl.1password.com"],
            capture_output=True, text=True, check=True
        )
        return result.stdout.strip()
    except Exception:
        return None


def get_user_email():
    email = os.environ.get("JIRA_USER_EMAIL")
    if email:
        return email
    try:
        result = subprocess.run(
            ["op", "read", "op://Personal/MCP/jira_user_email", "--account", "corjl.1password.com"],
            capture_output=True, text=True, check=True
        )
        return result.stdout.strip()
    except Exception:
        return None


API_TOKEN = get_api_token()
USER_EMAIL = get_user_email()


def jira_request(endpoint, method="GET", data=None):
    """Make a request to the Jira API."""
    url = f"{BASE_URL}/rest/api/3/{endpoint}"
    credentials = f"{USER_EMAIL}:{API_TOKEN}"
    basic_auth = base64.b64encode(credentials.encode()).decode()

    body = json.dumps(data).encode() if data else None
    req = urllib.request.Request(
        url,
        data=body,
        method=method,
        headers={
            "Authorization": f"Basic {basic_auth}",
            "Content-Type": "application/json",
            "Accept": "application/json"
        }
    )

    try:
        with urllib.request.urlopen(req, context=SSL_CONTEXT) as response:
            resp_body = response.read()
            return json.loads(resp_body) if resp_body else {}
    except urllib.error.HTTPError as e:
        body = e.read().decode() if e.fp else ""
        return {"error": str(e), "status": e.code, "detail": body}


def run_cmd(cmd):
    """Run a shell command and return stdout."""
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        return None
    return result.stdout.strip()


# --- Step 1: GitHub PR assignment ---

def get_current_branch():
    return run_cmd(["git", "branch", "--show-current"])


def find_pr_for_branch(branch):
    """Find open PR for the given branch."""
    output = run_cmd(["gh", "pr", "list", "--head", branch, "--json", "number,url", "--limit", "1"])
    if not output:
        return None
    prs = json.loads(output)
    return prs[0] if prs else None


def count_open_prs(github_username):
    """Count open PRs assigned to a GitHub user."""
    output = run_cmd([
        "gh", "api", f"search/issues?q=is:open+is:pr+assignee:{github_username}",
        "--jq", ".total_count"
    ])
    if output is None:
        return 999
    try:
        return int(output)
    except ValueError:
        return 999


def get_pr_counts():
    """Collect open PR counts for all testers."""
    pr_counts = []
    for tester in TESTERS:
        count = count_open_prs(tester["github"])
        pr_counts.append({"github": tester["github"], "count": count})
        print(f"  {tester['github']}: {count} open PRs", file=sys.stderr)
    return pr_counts


def select_tester_auto(pr_counts):
    """Select tester with fewest open PRs from pre-collected counts. Tie-break: first in list."""
    best = None
    best_count = float("inf")
    for tester in TESTERS:
        count = next((c["count"] for c in pr_counts if c["github"] == tester["github"]), 999)
        if count < best_count:
            best_count = count
            best = tester
    return best


def resolve_tester_by_alias(alias):
    """Resolve --assign alias (nhi/duyen/ly) or github username to a TESTERS entry."""
    key = alias.lower()
    github_user = ASSIGN_ALIASES.get(key, key)
    tester = next((t for t in TESTERS if t["github"].lower() == github_user.lower()), None)
    return tester


def assign_pr(pr_number, github_username):
    """Assign a GitHub PR to a user and add them as a reviewer."""
    run_cmd(["gh", "pr", "edit", str(pr_number), "--add-assignee", github_username])
    run_cmd(["gh", "pr", "edit", str(pr_number), "--add-reviewer", github_username])
    return True


# --- Step 2: Jira ticket assignment ---

def extract_jira_key(branch):
    """Extract Jira key like COR-1234 from branch name."""
    match = re.search(r"(COR-\d+)", branch, re.IGNORECASE)
    return match.group(1).upper() if match else None


def get_issue_reporter(issue_key):
    """Get the reporter of a Jira issue. Returns reporter dict or None."""
    result = jira_request(f"issue/{issue_key}?fields=reporter")
    if "error" in result:
        return None
    return result.get("fields", {}).get("reporter")


def search_jira_user(query):
    """Search for a Jira user by query string."""
    encoded = urllib.parse.quote(query)
    result = jira_request(f"user/search?query={encoded}&maxResults=5")
    if isinstance(result, list) and result:
        return result[0]
    return None


def find_testers_field():
    """Auto-discover the Testers custom field ID."""
    result = jira_request("field")
    if isinstance(result, list):
        for field in result:
            name = field.get("name", "").lower()
            if name == "testers" or name == "tester":
                return field.get("id")
    return None


def get_transitions(issue_key):
    """Get available transitions for an issue."""
    result = jira_request(f"issue/{issue_key}/transitions")
    return result.get("transitions", []) if "error" not in result else []


def assign_jira_issue(issue_key, account_id):
    """Set the assignee on a Jira issue."""
    return jira_request(f"issue/{issue_key}/assignee", method="PUT", data={"accountId": account_id})


def update_jira_testers(issue_key, testers_field_id, account_id):
    """Set the Testers field on a Jira issue."""
    return jira_request(f"issue/{issue_key}", method="PUT", data={
        "fields": {
            testers_field_id: [{"accountId": account_id}]
        }
    })


def find_qc_transition(transitions):
    """Find a 'To QC' or 'QC Testing' transition in the list."""
    for t in transitions:
        name = t.get("name", "").lower()
        if "to qc" in name or ("qc" in name and "test" in name) or name == "qc":
            return t
    return None


def transition_to_qc_testing(issue_key):
    """Transition issue to To QC status.
    If not directly available, tries 'Start' first (moves to In Progress), then retries."""
    transitions = get_transitions(issue_key)

    # Try direct transition to QC
    qc = find_qc_transition(transitions)
    if qc:
        result = jira_request(f"issue/{issue_key}/transitions", method="POST", data={"transition": {"id": qc["id"]}})
        return qc["name"], result

    # Try 'Start' to move to In Progress, then retry
    for t in transitions:
        if t.get("name", "").lower() == "start":
            jira_request(f"issue/{issue_key}/transitions", method="POST", data={"transition": {"id": t["id"]}})
            retried = get_transitions(issue_key)
            qc = find_qc_transition(retried)
            if qc:
                result = jira_request(f"issue/{issue_key}/transitions", method="POST", data={"transition": {"id": qc["id"]}})
                return qc["name"], result
            transitions = retried
            break

    return None, {"error": "No 'To QC' transition found", "available": [t["name"] for t in transitions]}


def main():
    parser = argparse.ArgumentParser(description="Auto-assign PR and Jira to tester")
    parser.add_argument("--jira-key", help="Jira issue key (e.g., COR-1234). Auto-detected from branch if not provided.")
    parser.add_argument("--assign", help="Force assign to a specific tester by alias (nhi, duyen, ly) or github username.")
    parser.add_argument("--dry-run", action="store_true", help="Propose tester without assigning. Outputs JSON proposal.")
    args = parser.parse_args()

    # Validate Jira credentials
    if not API_TOKEN or not USER_EMAIL:
        print(json.dumps({"error": "JIRA_API_TOKEN or JIRA_USER_EMAIL not set"}))
        sys.exit(1)

    branch = get_current_branch()
    if not branch:
        print(json.dumps({"error": "Could not determine current branch"}))
        sys.exit(1)

    print(f"Branch: {branch}", file=sys.stderr)

    # --- Find PR ---
    pr = find_pr_for_branch(branch)
    if not pr:
        print(json.dumps({"error": f"No open PR found for branch '{branch}'"}))
        sys.exit(1)

    pr_number = pr["number"]
    pr_url = pr["url"]
    print(f"Found PR #{pr_number}: {pr_url}", file=sys.stderr)

    # --- Select tester ---
    print("Counting open PRs per tester...", file=sys.stderr)
    pr_counts = get_pr_counts()

    if args.assign:
        tester = resolve_tester_by_alias(args.assign)
        if not tester:
            print(json.dumps({"error": f"Unknown tester alias or github username: '{args.assign}'. Use: nhi, duyen, ly"}))
            sys.exit(1)
        print(f"Tester overridden by --assign: {tester['github']}", file=sys.stderr)
    else:
        tester = select_tester_auto(pr_counts)

    github_user = tester["github"]
    print(f"Selected tester: {github_user}", file=sys.stderr)

    # --- Jira key ---
    jira_key = args.jira_key or extract_jira_key(branch)
    if not jira_key:
        print(json.dumps({
            "error": "Could not extract Jira key from branch name",
            "hint": "Run again with --jira-key COR-XXXX",
            "branch": branch,
            "pr_url": pr_url,
        }))
        sys.exit(1)

    print(f"Jira key: {jira_key}", file=sys.stderr)

    # --- Reporter detection ---
    reporter_tester = None
    reporter = get_issue_reporter(jira_key)
    if reporter:
        reporter_name = reporter.get("displayName", "")
        # Check if reporter matches any known tester (by jira display name)
        for t in TESTERS:
            if t["jira"].lower() in reporter_name.lower() or reporter_name.lower() in t["jira"].lower():
                reporter_tester = t
                break
        print(f"Reporter: {reporter_name}", file=sys.stderr)

    # --- Dry-run: output proposal and exit ---
    if args.dry_run:
        proposal = {
            "dry_run": True,
            "proposed_tester": {
                "github": github_user,
                "jira": tester["jira"]
            },
            "branch": branch,
            "pr": {
                "number": pr_number,
                "url": pr_url
            },
            "jira": {
                "key": jira_key,
                "url": f"{SITE_URL}/browse/{jira_key}"
            },
            "pr_counts": pr_counts,
            "reporter_tester": {
                "github": reporter_tester["github"],
                "jira": reporter_tester["jira"]
            } if reporter_tester else None
        }
        print(json.dumps(proposal, indent=2))
        return

    # --- Actual assignment ---
    assign_pr(pr_number, github_user)
    print(f"Assigned PR #{pr_number} to {github_user} (assignee + reviewer)", file=sys.stderr)

    # Find Jira user for the selected tester
    jira_user = search_jira_user(tester["jira"])
    if not jira_user:
        print(json.dumps({
            "error": f"Could not find Jira user for '{tester['jira']}'",
            "pr_url": pr_url,
            "pr_assigned_to": github_user
        }))
        sys.exit(1)

    account_id = jira_user["accountId"]
    jira_display_name = jira_user.get("displayName", github_user)
    print(f"Jira user: {jira_display_name} ({account_id})", file=sys.stderr)

    # Assign issue
    assign_result = assign_jira_issue(jira_key, account_id)
    if "error" in assign_result:
        print(f"Warning: Could not assign issue: {assign_result}", file=sys.stderr)

    # Set Testers field
    testers_field_id = find_testers_field()
    if testers_field_id:
        testers_result = update_jira_testers(jira_key, testers_field_id, account_id)
        if "error" in testers_result:
            print(f"Warning: Could not set Testers field: {testers_result}", file=sys.stderr)
    else:
        print("Warning: Testers custom field not found, skipping", file=sys.stderr)

    # Transition to QC Testing
    transition_name, transition_result = transition_to_qc_testing(jira_key)
    if transition_name:
        print(f"Transitioned to: {transition_name}", file=sys.stderr)
    else:
        print(f"Warning: Could not transition: {transition_result}", file=sys.stderr)

    jira_url = f"{SITE_URL}/browse/{jira_key}"

    # --- Final output ---
    output = {
        "success": True,
        "tester": {
            "github": github_user,
            "jira": jira_display_name
        },
        "branch": branch,
        "pr": {
            "number": pr_number,
            "url": pr_url
        },
        "jira": {
            "key": jira_key,
            "url": jira_url
        },
        "pr_counts": pr_counts
    }
    print(json.dumps(output, indent=2))


if __name__ == "__main__":
    main()
