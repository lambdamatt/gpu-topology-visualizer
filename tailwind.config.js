/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'topo-gpu': '#22c55e',
        'topo-gpu-node': '#16a34a',
        'topo-leaf': '#3b82f6',
        'topo-spine': '#8b5cf6',
        'topo-core': '#f59e0b',
      },
    },
  },
  plugins: [],
}
