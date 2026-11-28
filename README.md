# Pebble OS

A tiny phone operating system that runs in a desktop window, built with Node.js + Electron.

## Run it
1. Install Node.js 18+ from https://nodejs.org
2. In this folder:
   npm install
   npm start

## Using it
- Click or swipe up on the lock screen to unlock.
- Click the bar at the bottom (or press Esc) to go home / lock.
- Click the status bar at the top for quick settings.
- Apps: Browser, Music (built-in synth tracks + play your own audio files), Notes, Calculator, Clock + Stopwatch, Files (read-only home folder), Snake, Settings.
- The window is resizable and the phone scales to fit it.

## Add your own app
Open renderer/apps.js and call registerApp({ name, color, icon, render(view) { ... } }).
Return a function from render() if you need cleanup when the app closes.
