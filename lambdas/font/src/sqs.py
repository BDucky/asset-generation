# pylint: disable=missing-function-docstring
import boto3

sqs = boto3.client("sqs")


def sqs_create_queue(sqs_queue_name):
    response = sqs.create_queue(
        QueueName=sqs_queue_name,
        Attributes={"DelaySeconds": "60", "MessageRetentionPeriod": "86400"},
    )
    return response["QueueUrl"]


def sqs_send_message(queue_url, message_body):
    response = sqs.send_message(
        QueueUrl=queue_url,
        DelaySeconds=10,
        MessageBody=message_body,
    )
    return response["MessageId"]
