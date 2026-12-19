// Preview builds only: swap in a fake Tauri backend before any page code runs.
import { installMockTauri } from "$lib/dev/mockTauri";

if (import.meta.env.VITE_MOCK_IPC) installMockTauri();
