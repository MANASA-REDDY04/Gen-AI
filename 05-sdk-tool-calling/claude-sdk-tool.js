import { Anthropic } from "@anthropic-ai/sdk";
import "dotenv/config";
import axios from "axios";

const client = new Anthropic();

async function getWeatherData(city){
  const url = `https://wttr.in/${city.toLowerCase()}?format=%C+%t`;
  const response = await axios.get(url, {responseType: 'text'});
  const parsedResult = JSON.stringify({city, weatherInfo: response.data})
  return parsedResult;
}

const tools = [
  {
    name: "getWeatherdata",
    description: "get's the weather data of the given city",
    input_schema: {
      type: "object",
      properties: {city: {type: "string"}},
      required: ["city"]
    }
  }
]

const MESSAGES_DB = [];

const USER_PROMPT = "What is the weather likely in Hyderabad, Telangana?";
MESSAGES_DB.push({content: USER_PROMPT, role: 'user'});

async function init(){

  const response = await client.messages.create({
    max_tokens: 1024,
    messages: MESSAGES_DB,
    model: 'claude-sonnet-4-6',
    tools,
  })

  console.log(response.content);

  const toolCall = response.content.find((idx) => idx.type === "tool_use");
  const result = await getWeatherData(toolCall.input.city);

  MESSAGES_DB.push({role: 'assistant', content: response.content});
  MESSAGES_DB.push({
    role: "user",
    content: [
      {
        type: "tool_result",
        tool_use_id: toolCall.id,
        content: result
      }
    ]
  })

  const secondResponse = await client.messages.create({
    max_tokens: 1024,
    messages: MESSAGES_DB,
    tools,
    model: 'claude-sonnet-4-6'
  })

  console.log(secondResponse.content[0].text);
}

init();
