import { GoogleGenAI } from "@google/genai";
import "dotenv/config";

const client = new GoogleGenAI();

async function init(){
  const response = await client.interactions.create({
    model: "gemini-2.5-flash",
    input: "Hi, this is Manasa"
  })

  console.log(response.output_text);
}

init();
