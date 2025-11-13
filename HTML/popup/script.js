// Toggle the chatbot visibility
function toggleChatbot() {
  const chatbot = document.getElementById('chatbot-popup');
  chatbot.style.display = (chatbot.style.display === 'none' || chatbot.style.display === '') ? 'flex' : 'none';
}

// Send message to n8n webhook and get the response
async function sendMessage() {
  const userInput = document.getElementById('user-input').value;
  const messagesContainer = document.getElementById('messages');

  if (userInput.trim() === '') return;

  // Show the user's message
  messagesContainer.innerHTML += `<div class="user-msg">User: ${userInput}</div>`;

  // Send message to n8n webhook
  const response = await fetch('https://manh2812.app.n8n.cloud/webhook/chatbot', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ question: userInput }),
  });

  const data = await response.json();

  // Display the chatbot's response
  messagesContainer.innerHTML += `<div class="chatbot-msg">Chatbot: ${data.answer}</div>`;
  document.getElementById('user-input').value = '';
  messagesContainer.scrollTop = messagesContainer.scrollHeight; // Auto-scroll to the bottom
}
