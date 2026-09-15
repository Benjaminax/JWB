import { useState, useCallback, useEffect, useRef } from 'react';

export function useAiEvaluation() {
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<string | null>(null);
  const [displayedResult, setDisplayedResult] = useState<string | null>(null);
  const typingTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (typingTimerRef.current) {
      clearInterval(typingTimerRef.current);
    }
    
    if (!aiResult) {
      setDisplayedResult(null);
      return;
    }
    
    let currentIndex = 0;
    setDisplayedResult("");
    
    typingTimerRef.current = setInterval(() => {
      if (currentIndex < aiResult.length) {
        setDisplayedResult(prev => (prev || "") + aiResult.charAt(currentIndex));
        currentIndex++;
      } else {
        if (typingTimerRef.current) clearInterval(typingTimerRef.current);
      }
    }, 15);
    
    return () => {
      if (typingTimerRef.current) clearInterval(typingTimerRef.current);
    };
  }, [aiResult]);

  const evaluatePrompt = useCallback(async (prompt: string) => {
    if (!prompt.trim()) return;
    setIsAiLoading(true);
    setAiResult(null);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const apiBaseUrl = (import.meta as any).env?.VITE_API_URL || "http://localhost:3001";
      const response = await fetch(`${apiBaseUrl}/api/ai/evaluate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt })
      });
      const data = await response.json();
      setAiResult(data.result);
    } catch (e) {
      setAiResult("Error evaluating task with AI.");
    } finally {
      setIsAiLoading(false);
    }
  }, []);

  const clearResult = useCallback(() => setAiResult(null), []);

  return {
    isAiLoading,
    aiResult: displayedResult,
    evaluatePrompt,
    clearResult
  };
}
