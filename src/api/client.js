import axios from "axios";

const client = axios.create({
  baseURL: "http://localhost:8000",
  timeout: 60000,
});

export const uploadPortfolio = async (file) => {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await client.post("/api/portfolio/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
};

export const analyzePortfolio = async (session_id, clarification = null) => {
  const { data } = await client.post("/api/portfolio/analyze", {
    session_id,
    clarification,
  });
  return data;
};

export const getPortfolioData = async (session_id) => {
  const { data } = await client.get(`/api/portfolio/data/${session_id}`);
  return data;
};

export const prefillTaxFromPortfolio = async (session_id) => {
  const { data } = await client.get(`/api/portfolio/tax-prefill/${session_id}`);
  return data;
};

export const analyzeTax = async (formData, clarification = null) => {
  const payload = {
    ...formData,
    clarification,
  };
  const { data } = await client.post("/api/tax/analyze", payload);
  return data;
};

export const getHealth = async () => {
  const { data } = await client.get("/health");
  return data;
};

export default client;
