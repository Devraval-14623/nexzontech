const services = [
  {
    no: "01",
    tag: "BUSINESS",
    title: "Basic Business Website",
    body: "A polished, practical home for your services, story and contact details.",
    price: "₹15,000",
  },
  {
    no: "02",
    tag: "HOSPITALITY",
    title: "Restaurant Website",
    body: "Bring your menu, location and the feeling of your place online.",
    price: "₹30,000",
  },
  {
    no: "03",
    tag: "COMMERCE",
    title: "E-commerce Website",
    body: "A storefront that puts your products in front of more people.",
    price: "₹85,000",
  },
  {
    no: "04",
    tag: "MADE-TO-FIT",
    title: "Custom Website",
    body: "Have something specific in mind? Let’s shape the right solution.",
    price: "₹90,000+",
  },
];

const nav = document.querySelector(".nav");
const menuButton = document.querySelector(".menu-button");
const serviceSelect = document.querySelector('[name="service"]');
const showcaseTabs = [...document.querySelectorAll("[data-tab]")];
const showcaseFeature = document.querySelector(".showcase-feature");
const chatPanel = document.querySelector(".chatbot-panel");
const chatToggle = document.querySelector(".chat-toggle");
const chatBody = document.querySelector(".chatbot-body");
const chatForm = document.querySelector(".chatbot-form");

function scrollToSection(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  nav.classList.remove("open");
  menuButton.setAttribute("aria-expanded", "false");
}

function openChat() {
  chatPanel.hidden = false;
  chatToggle.setAttribute("aria-expanded", "true");
  chatToggle.setAttribute("aria-label", "Close Nexzon quote assistant");
  chatForm.elements.message.focus();
}

function closeChat() {
  chatPanel.hidden = true;
  chatToggle.setAttribute("aria-expanded", "false");
  chatToggle.setAttribute("aria-label", "Open Nexzon quote assistant");
  chatToggle.focus();
}

function chooseService(service) {
  serviceSelect.value = service;
  scrollToSection("contact");
}

document.addEventListener("click", (event) => {
  const scrollButton = event.target.closest("[data-scroll]");
  if (scrollButton) {
    scrollToSection(scrollButton.dataset.scroll);
    return;
  }

  const serviceCard = event.target.closest("[data-service]");
  if (serviceCard) {
    chooseService(serviceCard.dataset.service);
    return;
  }

  const enquiryButton = event.target.closest("[data-enquire]");
  if (enquiryButton) {
    chooseService(enquiryButton.dataset.enquire);
    return;
  }

  if (event.target.closest("[data-open-chat]")) {
    openChat();
  }
});

document.querySelectorAll(".service-card").forEach((card) => {
  card.addEventListener("keydown", (event) => {
    if (event.target === card && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      chooseService(card.dataset.service);
    }
  });
});

menuButton.addEventListener("click", () => {
  const isOpen = nav.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
});

showcaseTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const service = services[Number(tab.dataset.tab)];
    showcaseTabs.forEach((button) => {
      const active = button === tab;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
    });

    showcaseFeature.querySelector(".feature-number").textContent = `${service.no} / ${service.tag}`;
    showcaseFeature.querySelector("h3").textContent = service.title;
    showcaseFeature.querySelector("p").textContent = service.body;
    showcaseFeature.querySelector("strong").textContent = `Starting at ${service.price}`;
    showcaseFeature.querySelector("[data-enquire]").dataset.enquire = service.title;
  });
});

document.querySelectorAll(".faq-item > button").forEach((button) => {
  button.addEventListener("click", () => {
    const currentlyOpen = button.getAttribute("aria-expanded") === "true";
    document.querySelectorAll(".faq-item > button").forEach((item) => {
      item.setAttribute("aria-expanded", "false");
      item.nextElementSibling.hidden = true;
    });
    if (!currentlyOpen) {
      button.setAttribute("aria-expanded", "true");
      button.nextElementSibling.hidden = false;
    }
  });
});
document.querySelectorAll(".faq-item p").forEach((answer) => { answer.hidden = true; });

chatToggle.addEventListener("click", () => {
  if (chatPanel.hidden) openChat();
  else closeChat();
});
document.querySelector(".chat-close").addEventListener("click", closeChat);

function addChatMessage(message, type) {
  const bubble = document.createElement("div");
  bubble.className = `chatbot-message ${type}`;
  bubble.textContent = message;
  chatBody.append(bubble);
  chatBody.scrollTop = chatBody.scrollHeight;
}

function assistantReply(question) {
  const normalized = question.toLowerCase();
  if (normalized.includes("price")) {
    return "Our websites start at ₹15,000. Tell me what you’re building and I’ll point you to the right starting package.";
  }
  if (normalized.includes("service")) {
    return "For a business, the Basic Business Website is a great place to start. For online selling, choose E-commerce. Need something different? We can shape a Custom Website.";
  }
  return "Absolutely. Share your idea, preferred timeline, and the best way to reach you. I’ll help you take the next step.";
}

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const input = chatForm.elements.message;
  const question = input.value.trim();
  if (!question) return;
  input.value = "";
  addChatMessage(question, "user");
  window.setTimeout(() => addChatMessage(assistantReply(question), "bot"), 350);
});

document.querySelector(".contact-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const fields = new FormData(form);
  const name = String(fields.get("name")).trim();
  const email = String(fields.get("email")).trim();
  const service = String(fields.get("service")).trim();
  const idea = String(fields.get("idea")).trim();
  const status = document.querySelector(".form-status");
  const submitButton = form.querySelector('[type="submit"]');
  submitButton.disabled = true;
  status.textContent = "Sending your enquiry…";
  try {
    const response = await fetch("/api/inquiries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, service, idea }),
    });
    const hasJsonResponse = response.headers.get("content-type")?.includes("application/json");
    const result = hasJsonResponse
      ? await response.json()
      : {};
    if (!response.ok) {
      throw new Error(result.error || (hasJsonResponse
        ? "Unable to send your enquiry"
        : "The online enquiry service isn’t connected yet. Please email nexzontechnologies@gmail.com."));
    }
    form.reset();
    status.textContent = "Thanks — your enquiry has been received. Nexzon Technologies will follow up.";
  } catch (error) {
    status.textContent = error instanceof TypeError || error instanceof SyntaxError
      ? "The online enquiry service isn’t connected yet. Please email nexzontechnologies@gmail.com."
      : error.message;
  } finally {
    submitButton.disabled = false;
  }
});
