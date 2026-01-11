export async function saveSettingsToBackend(settings: any): Promise<{ success: boolean; error?: string }> {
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

    const data = await response.json()
    return { success: true }
  } catch (error) {
    console.error('Failed to save settings to backend:', error)
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }
  }
}
