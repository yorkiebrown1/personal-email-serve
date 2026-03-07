import type { EmailSettings } from '@/lib/types'

export async function saveSettingsToBackend(settings: Pick<EmailSettings, 'customDomain'>): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await fetch('/api/settings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        customDomain: settings.customDomain,
        timestamp: Date.now()
      })
    })

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    // Consume the response body to avoid resource leaks
    await response.json()
    return { success: true }
  } catch (error) {
    console.error('Failed to save settings to backend:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }
  }
}
