
export function execShellCommand(cmd: string): Promise<string> {
  const exec = require('child_process').exec;
  return new Promise((resolve, reject) => {
    exec(cmd, (error: Error, stdout: string) => {
      if (error) {
        console.error(error, 'error');
        reject('Shell exec error: ' + error);
      }
      resolve(stdout);
    });
  });
}