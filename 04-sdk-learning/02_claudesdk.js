import {Anthropic} from "@anthropic-ai/sdk";
import {z} from "zod";
import {zodOutputFormat} from "@anthropic-ai/sdk/helpers/zod";
import "dotenv/config"

const client = new Anthropic();

const StepsSchema = z.object({
  step_count: z.number(),
  step: z.string().describe("steps to make the recipe")
})
const RecipeSchema = z.object({
  ingredients: z.array(z.string()).describe("list of ingredients needed!"),
  steps:  z.array(StepsSchema).describe("array of steps!")
})

const USER_PROMPT = "I need a receipe for hot chocolate brownie!"

async function init(){
  const response = await client.messages.parse({
    max_tokens: 1024,
    messages: [{content: USER_PROMPT, role: "user"}],
    model: 'claude-sonnet-4-6',
    output_config: {format: zodOutputFormat(RecipeSchema)}
  })

  console.log(response.parsed_output);
}

init();