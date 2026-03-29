import { useMemo, useState } from "react";

const extractError = (error) => {
  if (error?.response?.data?.detail) return error.response.data.detail;
  if (error?.message) return error.message;
  return "Something went wrong.";
};

const useAgent = (analyzeFunc) => {
  const [status, setStatus] = useState("idle");
  const [result, setResult] = useState(null);
  const [toolLog, setToolLog] = useState([]);
  const [clarificationQ, setClarificationQ] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [lastInput, setLastInput] = useState(null);
  const [error, setError] = useState("");

  const markUploading = () => {
    setStatus("uploading");
    setError("");
  };

  const run = async (input) => {
    try {
      setLastInput(input);
      setStatus("analyzing");
      setError("");

      const response = await analyzeFunc(input, null);

      if (response?.status === "needs_clarification") {
        setStatus("needs_clarification");
        setClarificationQ(response.clarification || { reason: "Need more details", questions: [] });
        return response;
      }

      setResult(response);
      setToolLog(response?.tool_call_log || []);
      if (response?.session_id) setSessionId(response.session_id);
      setStatus("done");
      return response;
    } catch (err) {
      setStatus("error");
      setError(extractError(err));
      throw err;
    }
  };

  const submitClarification = async (answer) => {
    if (!lastInput) return null;

    try {
      setStatus("analyzing");
      const response = await analyzeFunc(lastInput, answer);

      if (response?.status === "needs_clarification") {
        setStatus("needs_clarification");
        setClarificationQ(response.clarification || { reason: "Need more details", questions: [] });
        return response;
      }

      setResult(response);
      setToolLog(response?.tool_call_log || []);
      if (response?.session_id) setSessionId(response.session_id);
      setStatus("done");
      return response;
    } catch (err) {
      setStatus("error");
      setError(extractError(err));
      throw err;
    }
  };

  const reset = () => {
    setStatus("idle");
    setResult(null);
    setToolLog([]);
    setClarificationQ("");
    setError("");
    setLastInput(null);
    setSessionId("");
  };

  return useMemo(
    () => ({
      status,
      result,
      toolLog,
      clarificationQ,
      run,
      submitClarification,
      sessionId,
      setSessionId,
      markUploading,
      reset,
      error,
    }),
    [status, result, toolLog, clarificationQ, sessionId, error]
  );
};

export default useAgent;
