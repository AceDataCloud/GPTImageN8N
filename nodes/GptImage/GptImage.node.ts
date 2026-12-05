import { NodeConnectionTypes, NodeOperationError } from "n8n-workflow";
import type {
  IDataObject,
  IExecuteFunctions,
  INodeExecutionData,
  INodeType,
  INodeTypeDescription,
} from "n8n-workflow";
import {
  failure,
  object,
  output,
  request,
  requiredText,
  submissionResult,
  taskIds,
  taskResult,
  validateTaskIdentity,
} from "./helpers";
import { properties } from "./properties";
import { buildRequest } from "./request";
import { binaryEditBody } from "./binary";
export class GptImage implements INodeType {
  description: INodeTypeDescription = {
    displayName: "GPT Image",
    name: "gptImage",
    icon: { light: "file:icon.png", dark: "file:icon.dark.png" },
    group: ["transform"],
    version: 1,
    subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
    description:
      "Generate and edit GPT Image visuals and retrieve the same task through Ace Data Cloud",
    defaults: { name: "GPT Image" },
    inputs: [NodeConnectionTypes.Main],
    outputs: [NodeConnectionTypes.Main],
    usableAsTool: true,
    credentials: [{ name: "aceDataGptImageApi", required: true }],
    codex: {
      alias: ["gpt image", "gpt-image", "image generation"],
      categories: ["Marketing & Content"],
      resources: {
        primaryDocumentation: [
          {
            url: "https://github.com/AceDataCloud/GPTImageN8N#use-the-node",
          },
        ],
        credentialDocumentation: [
          {
            url: "https://github.com/AceDataCloud/GPTImageN8N#credentials",
          },
        ],
      },
    },
    properties,
  };
  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const result: INodeExecutionData[] = [];
    const credential = "aceDataGptImageApi";
    for (let index = 0; index < this.getInputData().length; index++) {
      try {
        const resource = this.getNodeParameter("resource", index) as string;
        const operation = this.getNodeParameter("operation", index) as string;
        const simplify = this.getNodeParameter(
          "simplify",
          index,
          true,
        ) as boolean;
        if (resource === "task") {
          let body: IDataObject;
          if (operation === "get")
            body = {
              action: "retrieve",
              id: requiredText(
                this.getNodeParameter("taskId", index),
                "Task ID",
              ),
            };
          else if (operation === "getByTrace")
            body = {
              action: "retrieve",
              trace_id: requiredText(
                this.getNodeParameter("traceId", index),
                "Trace ID",
              ),
            };
          else if (operation === "getMany")
            body = {
              action: "retrieve_batch",
              ids: taskIds(this.getNodeParameter("taskIds", index)),
            };
          else if (operation === "getManyByTrace")
            body = {
              action: "retrieve_batch",
              trace_ids: taskIds(
                this.getNodeParameter("traceIds", index),
                "Trace IDs",
              ),
            };
          else
            throw new NodeOperationError(
              this.getNode(),
              "Select a supported task operation",
            );
          const response = await request(
            this,
            credential,
            "/openai/tasks",
            body,
          );
          const batch =
            operation === "getMany" || operation === "getManyByTrace";
          const records = batch ? response.items : [response];
          if (!Array.isArray(records))
            throw new NodeOperationError(
              this.getNode(),
              "The service returned an unexpected task list",
            );
          const valid = records.map((record) => object(record));
          if (valid.some((record) => !record.id && !record.task_id))
            throw new NodeOperationError(
              this.getNode(),
              "The task was not found. Check the task ID and API credential",
            );
          const ids =
            typeof body.id === "string"
              ? [body.id]
              : Array.isArray(body.ids)
                ? (body.ids as string[])
                : [];
          const traces =
            typeof body.trace_id === "string"
              ? [body.trace_id]
              : Array.isArray(body.trace_ids)
                ? (body.trace_ids as string[])
                : [];
          for (const record of valid) validateTaskIdentity(record, ids, traces);
          result.push(
            ...output(
              this,
              valid.map((record) => (simplify ? taskResult(record) : record)),
              index,
            ),
          );
          continue;
        }

        if (resource !== "image")
          throw new NodeOperationError(
            this.getNode(),
            "Select a supported resource",
          );
        const spec = buildRequest(this, index);
        const multipart = spec.binaryEdit
          ? await binaryEditBody(this, index, spec.body, spec.binaryEdit)
          : undefined;
        const response = await request(
          this,
          credential,
          spec.endpoint,
          multipart?.body ?? spec.body,
          "POST",
          multipart?.headers ?? spec.headers,
        );
        const normalized = submissionResult(response);
        result.push(...output(this, [simplify ? normalized : response], index));
      } catch (error) {
        result.push(failure(this, error, index));
      }
    }
    return [result];
  }
}
