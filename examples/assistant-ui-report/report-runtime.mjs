"use client";

import { createElement as h, useMemo, useRef, useState } from "react";
import { AssistantRuntimeProvider, useExternalStoreRuntime, useThreadMessages } from "@assistant-ui/core/react";

export const question = "Will 350 units last the month?";

function transcript(report) {
  if (report === null) return [];
  let answer = "Check the original request before continuing.";
  if (report.status === "sending") {
    answer = "Saving the forecast request…";
  } else if (report.status === "pending") {
    answer = "Forecast saved. Check again after the worker finishes.";
  } else if (report.status === "succeeded") {
    const { stockouts, trials } = report.result;
    answer = `Demand exceeded stock in ${stockouts} of ${trials.toLocaleString("en-US")} simulated months.`;
  }
  // Rebuild the same two messages on each read. A check adds no new turn.
  return [
    { id: "question", role: "user", content: question },
    { id: "forecast", role: "assistant", content: answer },
  ];
}

// Mount once per approved report. Only a fresh approval starts with null.
export function useReportRuntime(report, save) {
  const sent = useRef(false);
  const messages = useMemo(() => transcript(report), [report]);
  return useExternalStoreRuntime({
    messages,
    convertMessage: message => message,
    isDisabled: report !== null,
    async onNew({ role, content }) {
      if (sent.current || report !== null) return;
      if (role !== "user" || content.length !== 1 ||
          content[0].type !== "text" || content[0].text !== question) return;
      sent.current = true;
      // The app owns the approved inputs. Never send arbitrary chat text.
      await save();
    },
  });
}

function Messages() {
  const messages = useThreadMessages();
  return h("ol", null, messages.map(({ id, role, content }) =>
    h("li", { key: id, "data-role": role }, content[0].text)
  ));
}

const unconfirmed = { status: "unknown" };

// The host supplies the current snapshot and refreshes it after a save or check.
// Key the component that owns that snapshot by revision.
export function ReportThread({ report, save, onCheck }) {
  const checkRunning = useRef(false);
  const [checking, setChecking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [used, setUsed] = useState(report !== null);
  if (report !== null && !used) setUsed(true);

  // An empty read must not turn a used approval back into a fresh one.
  const current = report === null && !used ? null : report ?? unconfirmed;
  const runtime = useReportRuntime(current, async () => {
    setUsed(true);
    await save();
  });
  const canCheck = typeof onCheck === "function" && (current?.status === "pending" || current?.status === "unknown");

  async function check() {
    // The ref blocks a second click before React disables the button.
    if (checkRunning.current) return;
    checkRunning.current = true;
    setFailed(false);
    setChecking(true);
    try {
      await onCheck();
    } catch {
      setFailed(true);
    } finally {
      checkRunning.current = false;
      setChecking(false);
    }
  }

  return h(AssistantRuntimeProvider, { runtime },
    current === null
      ? h("button", { type: "button", onClick: () => runtime.thread.append(question) }, question)
      : h(Messages),
    canCheck && failed ? h("p", { role: "alert" }, "Couldn’t check the saved request. Check again.") : null,
    canCheck
      ? h("button", { type: "button", disabled: checking, onClick: check }, "Check saved request")
      : null
  );
}
