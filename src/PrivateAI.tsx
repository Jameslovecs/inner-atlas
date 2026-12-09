import { useEffect, useRef, useState } from "react";
import { Cpu, LoaderCircle, ShieldCheck } from "lucide-react";
import { loadAI, stopAI } from "./semantic";
import { Modal } from "./ui";

export function usePrivateAI() {
  const [state, setState] = useState<"off" | "loading" | "ready">("off");
  const [progress, setProgress] = useState(0),
    [error, setError] = useState("");
  const request = useRef(0);
  useEffect(
    () => () => {
      request.current++;
      stopAI();
    },
    [],
  );
  async function enable() {
    const id = ++request.current;
    setState("loading");
    setProgress(0);
    setError("");
    try {
      await loadAI((n) => {
        if (id === request.current) setProgress(n);
      });
      if (id === request.current) setState("ready");
    } catch {
      if (id === request.current) {
        setState("off");
        setError(
          "AI could not load. Text matching and manual review still work.",
        );
      }
    }
  }
  function disable() {
    request.current++;
    stopAI();
    setState("off");
  }
  return { state, progress, error, enable, disable };
}
export function PrivateAIControl({
  ai,
}: {
  ai: ReturnType<typeof usePrivateAI>;
}) {
  const [consent, setConsent] = useState(false);
  return (
    <>
      <button
        className={`private-ai-control ${ai.state === "ready" ? "enabled" : ""}`}
        onClick={() => (ai.state === "off" ? setConsent(true) : ai.disable())}
      >
        {ai.state === "loading" ? (
          <LoaderCircle size={15} className="spin" />
        ) : (
          <Cpu size={15} />
        )}
        {ai.state === "loading"
          ? `Loading AI ${ai.progress}% · Cancel`
          : ai.state === "ready"
            ? "Private AI on · Turn off"
            : "Enable private AI"}
      </button>
      {ai.error && (
        <p className="studio-footnote" role="status">
          {ai.error}
        </p>
      )}
      {consent && (
        <Modal
          title="A little more understanding. All on your device."
          onClose={() => setConsent(false)}
        >
          <p>
            The optional AI finds related meanings and suggests memory
            categories. You review what it gets right. It does not generate
            advice or train a new model on you.
          </p>
          <ul className="plain-list">
            <li>Free. No account or API key.</li>
            <li>
              A first download of roughly 25–50 MB plus the browser runtime.
              Initial loading may take a minute.
            </li>
            <li>
              Model files come from Hugging Face and jsDelivr. They receive
              download requests; your text stays here.
            </li>
            <li>
              Works for this session. You can turn it off at any time.
              Downloaded files may stay cached.
            </li>
          </ul>
          <div className="modal-actions">
            <button className="btn secondary" onClick={() => setConsent(false)}>
              Keep it simple
            </button>
            <button
              className="btn primary"
              onClick={() => {
                setConsent(false);
                void ai.enable();
              }}
            >
              <ShieldCheck size={17} />
              Enable private AI
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
