import type { INodeProperties } from 'n8n-workflow';
import { gptImageModels } from './models';
export const properties: INodeProperties[] = [
  {
    "displayName": "Resource",
    "name": "resource",
    "type": "options",
    "default": "image",
    "options": [
      {
        "name": "Image",
        "value": "image"
      },
      {
        "name": "Task",
        "value": "task"
      }
    ],
    "noDataExpression": true
  },
  {
    "displayName": "Operation",
    "name": "operation",
    "type": "options",
    "default": "generate",
    "displayOptions": {
      "show": {
        "resource": [
          "image"
        ]
      }
    },
    "options": [
      {
        "name": "Edit",
        "value": "edit",
        "description": "Edit or combine reference images",
        "action": "Edit an image"
      },
      {
        "name": "Generate",
        "value": "generate",
        "description": "Generate images from a prompt",
        "action": "Generate an image"
      }
    ],
    "noDataExpression": true
  },
  {
    "displayName": "Operation",
    "name": "operation",
    "type": "options",
    "default": "get",
    "displayOptions": {
      "show": {
        "resource": [
          "task"
        ]
      }
    },
    "options": [
      {
        "name": "Get",
        "value": "get",
        "description": "Retrieve one existing task",
        "action": "Get a task"
      },
      {
        "name": "Get by Trace ID",
        "value": "getByTrace",
        "description": "Retrieve the original task using its trace ID",
        "action": "Get a task by trace ID"
      },
      {
        "name": "Get Many",
        "value": "getMany",
        "description": "Retrieve up to 50 specific task IDs",
        "action": "Get many tasks"
      },
      {
        "name": "Get Many by Trace IDs",
        "value": "getManyByTrace",
        "description": "Retrieve tasks matching up to 50 trace IDs",
        "action": "Get many tasks by trace IDs"
      }
    ],
    "noDataExpression": true
  },
  {
    "displayName": "Task ID",
    "name": "taskId",
    "type": "string",
    "default": "",
    "displayOptions": {
      "show": {
        "resource": [
          "task"
        ],
        "operation": [
          "get"
        ]
      }
    },
    "required": true,
    "description": "The task ID returned by a generation operation"
  },
  {
    "displayName": "Task IDs",
    "name": "taskIds",
    "type": "string",
    "default": "",
    "displayOptions": {
      "show": {
        "resource": [
          "task"
        ],
        "operation": [
          "getMany"
        ]
      }
    },
    "required": true,
    "description": "Up to 50 comma-separated task IDs"
  },
  {
    "displayName": "Trace ID",
    "name": "traceId",
    "type": "string",
    "default": "",
    "displayOptions": {
      "show": {
        "resource": [
          "task"
        ],
        "operation": [
          "getByTrace"
        ]
      }
    },
    "required": true,
    "description": "The trace ID from the original image request"
  },
  {
    "displayName": "Trace IDs",
    "name": "traceIds",
    "type": "string",
    "default": "",
    "displayOptions": {
      "show": {
        "resource": [
          "task"
        ],
        "operation": [
          "getManyByTrace"
        ]
      }
    },
    "required": true,
    "description": "Up to 50 comma-separated trace IDs from original image requests"
  },
  {
    "displayName": "Prompt",
    "name": "prompt",
    "type": "string",
    "default": "",
    "displayOptions": {
      "show": {
        "resource": [
          "image"
        ]
      }
    },
    "required": true,
    "typeOptions": {
      "rows": 4
    },
    "description": "Describe the result you want to create"
  },
  {
    "displayName": "Model",
    "name": "model",
    "type": "options",
    "default": "gpt-image-2",
    "displayOptions": {
      "show": {
        "resource": [
          "image"
        ]
      }
    },
    "options": gptImageModels.map((value) => ({ name: value, value }))
  },
  {
    "displayName": "Image Input",
    "name": "imageSource",
    "type": "options",
    "default": "url",
    "displayOptions": {
      "show": {
        "resource": ["image"],
        "operation": ["edit"]
      }
    },
    "options": [
      { "name": "Binary Data", "value": "binary" },
      { "name": "Image URLs", "value": "url" }
    ],
    "description": "Choose existing n8n binary fields or publicly accessible image URLs"
  },
  {
    "displayName": "Image URLs",
    "name": "imageUrls",
    "type": "string",
    "default": "",
    "displayOptions": {
      "show": {
        "resource": [
          "image"
        ],
        "operation": [
          "edit"
        ],
        "imageSource": [
          "url"
        ]
      }
    },
    "required": true,
    "typeOptions": {
      "rows": 3
    },
    "description": "One publicly accessible HTTP or HTTPS image URL per line, up to 16"
  },
  {
    "displayName": "Image Binary Fields",
    "name": "imageBinaryFields",
    "type": "string",
    "default": "data",
    "displayOptions": {
      "show": {
        "resource": ["image"],
        "operation": ["edit"],
        "imageSource": ["binary"]
      }
    },
    "required": true,
    "description": "Names of up to 16 input binary fields, separated by commas. Each PNG, JPEG or WebP image must be smaller than 40 MiB; the complete upload is limited to 45 MiB"
  },
  {
    "displayName": "Size",
    "name": "size",
    "type": "string",
    "default": "1024x1024",
    "displayOptions": {
      "show": {
        "resource": [
          "image"
        ]
      }
    },
    "description": "Auto or WIDTHxHEIGHT, for example 1024x1024 or 1536x1024"
  },
  {
    "displayName": "Quality",
    "name": "quality",
    "type": "options",
    "default": "auto",
    "displayOptions": {
      "show": {
        "resource": [
          "image"
        ]
      }
    },
    "options": [
      {
        "name": "Auto",
        "value": "auto"
      },
      {
        "name": "High",
        "value": "high"
      },
      {
        "name": "Low",
        "value": "low"
      },
      {
        "name": "Medium",
        "value": "medium"
      },
      {
        "name": "Max (2.5/2.6)",
        "value": "max"
      },
      {
        "name": "Xhigh (2.5/2.6)",
        "value": "xhigh"
      }
    ]
  },
  {
    "displayName": "Number of Images",
    "name": "count",
    "type": "number",
    "default": 1,
    "displayOptions": {
      "show": {
        "resource": [
          "image"
        ]
      }
    },
    "typeOptions": {
      "minValue": 1,
      "maxValue": 10,
      "numberPrecision": 0
    }
  },
  {
    "displayName": "Response Format",
    "name": "responseFormat",
    "type": "options",
    "default": "url",
    "displayOptions": {
      "show": {
        "resource": [
          "image"
        ]
      }
    },
    "options": [
      {
        "name": "Base64 JSON",
        "value": "b64_json"
      },
      {
        "name": "Image URL",
        "value": "url"
      }
    ]
  },
  {
    "displayName": "Options",
    "name": "options",
    "type": "collection",
    "default": {},
    "displayOptions": {
      "show": {
        "resource": [
          "image"
        ]
      }
    },
    "placeholder": "Add Option",
    "options": [
      {
        "displayName": "Background",
        "name": "background",
        "type": "options",
        "default": "auto",
        "options": [
          {
            "name": "Auto",
            "value": "auto"
          },
          {
            "name": "Opaque",
            "value": "opaque"
          },
          {
            "name": "Transparent",
            "value": "transparent"
          }
        ]
      },
      {
        "displayName": "Callback URL",
        "name": "callbackUrl",
        "type": "string",
        "default": "",
        "description": "Optional HTTPS webhook to receive the final result"
      },
      {
        "displayName": "Complexity",
        "name": "complexity",
        "type": "options",
        "default": "high",
        "description": "Composition planning for GPT Image 2.6 only",
        "options": [
          { "name": "High", "value": "high" },
          { "name": "Low", "value": "low" },
          { "name": "Medium", "value": "medium" }
        ]
      },
      {
        "displayName": "GIF Frame Count",
        "name": "frameCount",
        "type": "number",
        "default": 9,
        "description": "Number of frames, only when Output Format is GIF",
        "typeOptions": { "minValue": 2, "maxValue": 16, "numberPrecision": 0 }
      },
      {
        "displayName": "GIF Frame Duration (ms)",
        "name": "frameDurationMs",
        "type": "number",
        "default": 200,
        "description": "Duration per frame in milliseconds, only when Output Format is GIF",
        "typeOptions": { "minValue": 20, "maxValue": 655350, "numberPrecision": 0 }
      },
      {
        "displayName": "Input Fidelity",
        "name": "inputFidelity",
        "type": "options",
        "default": "high",
        "options": [
          {
            "name": "High",
            "value": "high"
          },
          {
            "name": "Low",
            "value": "low"
          }
        ],
        "description": "Reference preservation for image editing"
      },
      {
        "displayName": "Markup",
        "name": "markup",
        "type": "string",
        "default": "",
        "description": "For static GPT Image 2.6 edits, an HTTPS URL, PNG data URL or image_url JSON object for a transparent annotation matching the first reference image"
      },
      {
        "displayName": "Mask Binary Field",
        "name": "maskBinaryField",
        "type": "string",
        "default": "",
        "description": "With binary image input, the name of a PNG binary field with an alpha channel, up to 4 MiB and matching the first image's dimensions"
      },
      {
        "displayName": "Output Compression",
        "name": "outputCompression",
        "type": "number",
        "default": 100,
        "typeOptions": {
          "minValue": 0,
          "maxValue": 100,
          "numberPrecision": 0
        }
      },
      {
        "displayName": "Output Format",
        "name": "outputFormat",
        "type": "options",
        "default": "png",
        "options": [
          {
            "name": "gif",
            "value": "gif"
          },
          {
            "name": "jpeg",
            "value": "jpeg"
          },
          {
            "name": "png",
            "value": "png"
          },
          {
            "name": "webp",
            "value": "webp"
          }
        ]
      }
    ]
  },
  {
    "displayName": "Simplify",
    "name": "simplify",
    "type": "boolean",
    "default": true,
    "description": "Whether to return essential fields instead of the raw API response"
  }
];
