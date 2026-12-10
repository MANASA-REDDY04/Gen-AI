import {OpenAI} from "openai";
import "dotenv/config"

const client = new OpenAI();

async function init(){
  const response = await client.responses.create({
  model: 'gpt-4.1-mini',
  input: "Hello this is manasa!"
})

console.log(response.output_text);

}

init();