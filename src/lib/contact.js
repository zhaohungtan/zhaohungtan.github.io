(() => {
  const dialog = document.querySelector("#contact-dialog");
  if (typeof dialog?.showModal !== "function") return;

  const address = document.querySelector("#contact-recipient");
  const status = document.querySelector("#contact-copy-status");
  const topic = document.querySelector("#contact-topic");
  const gmail = document.querySelector("#contact-gmail");
  const outlook = document.querySelector("#contact-outlook");

  document.querySelectorAll("[data-contact-topic]").forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();

      const gmailDraft = new URL(link.href);
      const outlookDraft = new URL("https://outlook.live.com/mail/0/deeplink/compose");
      outlookDraft.searchParams.set("to", gmailDraft.searchParams.get("to"));
      outlookDraft.searchParams.set("subject", gmailDraft.searchParams.get("su"));

      topic.textContent = link.textContent;
      gmail.href = gmailDraft.href;
      outlook.href = outlookDraft.href;
      status.textContent = "";
      dialog.showModal();
    });
  });

  document.querySelector("#contact-copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(address.value);
      status.textContent = "Email address copied.";
    } catch {
      address.focus();
      address.select();
      status.textContent = "Email address selected. Copy it from the text field.";
    }
  });
})();
