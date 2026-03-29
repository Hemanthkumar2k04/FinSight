import { useEffect, useRef, useState } from "react";
import { Bot } from "lucide-react";

const FOCUSABLE =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

const ClarificationModal = ({ open, clarification, onSubmit }) => {
  const [answers, setAnswers] = useState({});
  const modalRef = useRef(null);

  useEffect(() => {
    if (!open) {
      setAnswers({});
      return;
    }

    const node = modalRef.current;
    const focusable = node.querySelectorAll(FOCUSABLE);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    first?.focus();

    const trap = (event) => {
      if (event.key !== "Tab") return;
      if (!first || !last) return;

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", trap);
    return () => document.removeEventListener("keydown", trap);
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label="Clarification required"
        className="w-full max-w-xl rounded-xl border-2 border-black bg-white p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]"
      >
        <div className="mb-6 flex items-center gap-4 border-b-2 border-black pb-4">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-lg border-2 border-black bg-emerald-400 text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
            <Bot size={24} strokeWidth={2.5} />
          </span>
          <div>
            <h3 className="text-xl font-black uppercase tracking-tight text-black">Need Clarification</h3>
            <p className="text-sm font-medium text-gray-600">{clarification?.reason || "This helps improve recommendation quality."}</p>
          </div>
        </div>

        <div className="max-h-[60vh] overflow-y-auto pr-2 space-y-6 scrollbar-thin scrollbar-thumb-black scrollbar-track-gray-100">
          {clarification?.questions?.map((q, idx) => (
            <div key={idx} className="rounded-lg border-2 border-black bg-gray-50 p-4 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
              <p className="mb-4 font-bold text-black">
                {idx + 1}. {q.question}
              </p>
              <div className="flex flex-col gap-3">
                {q.options?.map((option, oIdx) => (
                  <label
                    key={oIdx}
                    className={`group flex cursor-pointer items-center rounded-lg border-2 p-3 transition-all ${
                      answers[idx] === option
                        ? "border-black bg-emerald-300 text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] -translate-y-0.5"
                        : "border-black bg-white text-gray-700 hover:bg-gray-100 shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`question-${idx}`}
                      value={option}
                      checked={answers[idx] === option}
                      onChange={() => setAnswers((prev) => ({ ...prev, [idx]: option }))}
                      className="hidden"
                    />
                    <div
                      className={`mr-3 flex h-5 w-5 items-center justify-center rounded-full border-2 border-black bg-white`}
                    >
                      {answers[idx] === option && (
                        <div className="h-2.5 w-2.5 rounded-full bg-black" />
                      )}
                    </div>
                    <span className="font-bold">{option}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 flex justify-end">
          <button
            type="button"
            disabled={
              !clarification?.questions ||
              Object.keys(answers).length !== clarification.questions.length
            }
            onClick={() => {
              const formattedAnswer = clarification.questions
                .map((q, i) => `Q: ${q.question}\nA: ${answers[i]}`)
                .join("\n\n");
              onSubmit(formattedAnswer);
              setAnswers({});
            }}
            className="rounded-lg border-2 border-black bg-emerald-400 px-8 py-3 font-black uppercase tracking-wide text-black transition-all hover:-translate-y-1 hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-y-0 active:shadow-none disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none"
          >
            Submit Answers
          </button>
        </div>
      </div>
    </div>
  );
};

export default ClarificationModal;
