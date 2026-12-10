import {Anthropic} from "@anthropic-ai/sdk";
import "dotenv/config"

const client = new Anthropic();

async function init(){
  const response = await client.messages.create({
    max_tokens: 1024,
    messages: [{content: "hello, Manasa here!", role: "user"}],
    model: 'claude-sonnet-4-6'
  })

  console.log(response.content[0].text);
}

init();