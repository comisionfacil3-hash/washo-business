// backend/src/services/embedding.service.js
const Groq = require('groq-sdk');

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

/**
 * Genera embeddings usando Groq (modelo llama)
 * Nota: Groq no tiene API nativa de embeddings aún,
 * así que usamos una alternativa simple por ahora.
 * 
 * Para producción, considera:
 * - OpenAI Embeddings API
 * - Sentence Transformers local
 * - Cohere Embeddings
 */
async function generateEmbedding(text) {
  try {
    // OPCIÓN 1: Placeholder (para MVP sin embeddings)
    // Retorna un vector dummy de 1536 dimensiones
    // Esto permite que el código funcione sin embeddings reales
    const dummyEmbedding = new Array(1536).fill(0).map(() => Math.random() * 2 - 1);
    return dummyEmbedding;

    // OPCIÓN 2: Si tienes OpenAI API Key
    // const { Configuration, OpenAIApi } = require('openai');
    // const configuration = new Configuration({
    //   apiKey: process.env.OPENAI_API_KEY
    // });
    // const openai = new OpenAIApi(configuration);
    // const response = await openai.createEmbedding({
    //   model: 'text-embedding-ada-002',
    //   input: text
    // });
    // return response.data.data[0].embedding;

  } catch (error) {
    console.error('Error generating embedding:', error);
    throw error;
  }
}

/**
 * Busca items similares usando embeddings
 * Por ahora retorna null para que use búsqueda por texto
 */
async function searchSimilar(queryEmbedding, businessId, limit = 5) {
  // Esta función se implementará cuando tengamos embeddings reales
  // Por ahora retorna null para usar búsqueda por texto
  return null;
}

module.exports = {
  generateEmbedding,
  searchSimilar
};