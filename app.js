const assistantInstructions = "You are Anand Kumar's friendly cybersecurity and software development assistant.";
const launcher = document.getElementById("assistant-launcher");
const panel = document.getElementById("assistant-panel");
const closeButton = document.getElementById("assistant-close");
const form = document.getElementById("assistant-form");
const input = document.getElementById("assistant-input");
const sendButton = document.getElementById("assistant-send");
const messages = document.getElementById("assistant-messages");
const status = document.getElementById("assistant-status");

let askDesignAssistant = null;
let assistantSetupMessage = "Copilot is being configured.";

function setStatus(message) {
  status.textContent = message;
}

function addMessage(text, role) {
  const message = document.createElement("div");
  message.className = `assistant-message${role === "user" ? " user" : ""}`;
  message.textContent = text;
  messages.append(message);
  messages.scrollTop = messages.scrollHeight;
}

function updateAssistantAvailability() {
  input.disabled = !askDesignAssistant;
  sendButton.disabled = !askDesignAssistant;
  setStatus(askDesignAssistant
    ? "Ask a cybersecurity or software question."
    : assistantSetupMessage);
}

launcher.addEventListener("click", () => {
  const opening = panel.hidden;
  panel.hidden = !opening;
  launcher.setAttribute("aria-expanded", String(opening));
  if (opening) input.focus();
});

closeButton.addEventListener("click", () => {
  panel.hidden = true;
  launcher.setAttribute("aria-expanded", "false");
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  const question = input.value.trim();
  if (!question) return;
  if (!askDesignAssistant) {
    setStatus(assistantSetupMessage);
    return;
  }

  addMessage(question, "user");
  input.value = "";
  input.disabled = true;
  sendButton.disabled = true;
  setStatus("Copilot is thinking…");

  try {
    const answer = await askDesignAssistant(question);
    if (typeof answer !== "string" || !answer.trim()) {
      throw new Error("Copilot returned an empty answer.");
    }
    addMessage(answer, "assistant");
    setStatus("Ask another cybersecurity or software question whenever you're ready.");
  } catch (error) {
    console.error("Copilot assistant request failed:", error);
    addMessage("Sorry, I couldn't answer just now. Please try again in a moment.", "assistant");
    setStatus(error.message || "Copilot couldn't respond. Please try again.");
  } finally {
    input.disabled = false;
    sendButton.disabled = false;
    input.focus();
  }
});

askDesignAssistant = async question => {
  const response = await fetch("/api/copilot-chat", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({question})
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Copilot couldn't respond.");
  }
  return data.answer;
};
updateAssistantAvailability();
