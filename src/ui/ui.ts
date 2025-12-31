// UI code entry point
// This file contains the UI logic that runs in the iframe

document.addEventListener('DOMContentLoaded', () => {
  console.log('UI loaded');
  
  const extractBtn = document.getElementById('extract-btn') as HTMLButtonElement;
  const copyBtn = document.getElementById('copy-btn') as HTMLButtonElement;
  const loadingDiv = document.getElementById('loading') as HTMLDivElement;
  const outputContainer = document.getElementById('output-container') as HTMLDivElement;
  const outputTextarea = document.getElementById('output') as HTMLTextAreaElement;
  const errorDiv = document.getElementById('error') as HTMLDivElement;
  const noSelectionDiv = document.getElementById('no-selection') as HTMLDivElement;
  
  console.log('Extract button:', extractBtn);
  
  // Handle extraction button click → send message to plugin code
  extractBtn?.addEventListener('click', () => {
    console.log('Extract button clicked');
    
    // Hide all status divs
    hideAllStatus();
    
    // Show loading indicator
    loadingDiv.style.display = 'block';
    
    // Send message to plugin code to trigger extraction
    parent.postMessage({ pluginMessage: { type: 'extract' } }, '*');
    console.log('Message sent to plugin');
  });
  
  // Implement copy to clipboard functionality
  copyBtn?.addEventListener('click', () => {
    if (outputTextarea) {
      outputTextarea.select();
      document.execCommand('copy');
      
      // Provide visual feedback
      const originalText = copyBtn.textContent;
      copyBtn.textContent = '✓ Copied!';
      setTimeout(() => {
        copyBtn.textContent = originalText;
      }, 2000);
    }
  });
  
  // Helper function to hide all status divs
  function hideAllStatus() {
    loadingDiv.style.display = 'none';
    outputContainer.style.display = 'none';
    errorDiv.style.display = 'none';
    noSelectionDiv.style.display = 'none';
  }
  
  // Handle messages from plugin code (extraction results, errors, no selection)
  window.onmessage = (event) => {
    console.log('Message received from plugin:', event.data);
    const msg = event.data.pluginMessage;
    
    if (msg.type === 'extraction-complete') {
      console.log('Extraction complete');
      // Hide loading indicator
      loadingDiv.style.display = 'none';
      
      // Display JSON output in text area when extraction completes
      outputTextarea.value = msg.data;
      outputContainer.style.display = 'block';
      
    } else if (msg.type === 'extraction-error') {
      console.log('Extraction error:', msg.error);
      // Hide loading indicator
      loadingDiv.style.display = 'none';
      
      // Display error messages when extraction fails
      errorDiv.textContent = `❌ Error: ${msg.error}`;
      errorDiv.style.display = 'block';
      
    } else if (msg.type === 'no-selection') {
      console.log('No selection');
      // Hide loading indicator
      loadingDiv.style.display = 'none';
      
      // Display prompt when no nodes selected
      noSelectionDiv.style.display = 'block';
    }
  };
});
