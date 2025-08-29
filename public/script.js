const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');

/**
 * Formats bot responses from markdown-like text to safe HTML.
 * Handles lists, bold text, and code blocks.
 * @param {string} text - The plain text from the bot.
 * @returns {string} The formatted HTML string.
 */
function formatResponseAsHtml(text) {
  // Split by code blocks to treat them separately
  const blocks = text.split(/(```[\s\S]*?```)/g);
  let html = '';

  for (const block of blocks) {
    if (block.startsWith('```')) {
      const code = block.replace(/```\w*\n?/g, '').replace(/```/g, '');
      const escapedCode = code.replace(/</g, '&lt;').replace(/>/g, '&gt;');
      html += `<pre><code>${escapedCode.trim()}</code></pre>`;
    } else {
      // Process regular text blocks
      const paragraphs = block.trim().split('\n\n');
      paragraphs.forEach(p => {
        if (!p.trim()) return;

        let processedP = p
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
          .replace(/`([^`]+)`/g, '<code>$1</code>')
          .replace(/^\s*[*+-]\s(.*)/gm, '<li>$1</li>')
          .replace(/(<\/li>)\n<li>/g, '$1<li>') // Join list items
          .replace(/((?:<li>.*<\/li>)+)/s, '<ul>$1</ul>')
          .replace(/\n/g, '<br>');

        html += `<p>${processedP}</p>`;
      });
    }
  }
  // Clean up empty paragraphs and extra breaks around lists/code
  return html.replace(/<p>\s*<ul>/g, '<ul>').replace(/<\/ul>\s*<\/p>/g, '</ul>')
             .replace(/<p>\s*<pre>/g, '<pre>').replace(/<\/pre>\s*<\/p>/g, '</pre>')
             .replace(/<p><\/p>/g, '');
}

/**
 * Appends a message to the chat box and scrolls to the bottom.
 * @param {string} sender - The sender of the message ('user' or 'bot').
 * @param {string} text - The message content.
 * @returns {HTMLElement} The created message element.
 */
function appendMessage(sender, text) {
  const msg = document.createElement('div');
  msg.classList.add('message', sender);
  // User messages are always plain text for security
  // Bot messages can be plain text (like "Thinking...")
  msg.textContent = text; 
  chatBox.appendChild(msg);
  chatBox.scrollTop = chatBox.scrollHeight; // Auto-scroll to the latest message
  return msg;
}

form.addEventListener('submit', async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  // 1. Add user's message to the chat box
  appendMessage('user', userMessage);
  input.value = '';

  // 2. Show a temporary "Thinking..." message and keep a reference to it
  const thinkingMessage = appendMessage('bot', 'Thinking...');

  try {
    // 3. Send the user's message to the backend API
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: userMessage }],
      }),
    });

    if (!response.ok) {
      throw new Error(`Server error: ${response.status}`);
    }

    const data = await response.json();

    // 4. Replace "Thinking..." with the AI's reply or an appropriate message
    if (data && data.result) {
      // Render the formatted HTML response
      thinkingMessage.innerHTML = formatResponseAsHtml(data.result);
    } else {
      thinkingMessage.innerHTML = 'Sorry, no response received.';
    }
  } catch (error) {
    console.error('Failed to fetch from API:', error);
    thinkingMessage.textContent = 'Failed to get response from server.';
  }
});
