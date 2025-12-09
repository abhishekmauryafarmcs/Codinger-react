// Test script to check available Piston API runtimes
import axios from 'axios';

const PISTON_API_URL = 'https://emkc.org/api/v2/runtimes';

async function checkRuntimes() {
  try {
    const response = await axios.get(PISTON_API_URL);
    console.log('Available runtimes:');
    response.data.forEach(runtime => {
      console.log(`- ${runtime.language} ${runtime.version} (aliases: ${runtime.aliases?.join(', ') || 'none'})`);
    });
  } catch (error) {
    console.error('Error fetching runtimes:', error.message);
  }
}

checkRuntimes();
