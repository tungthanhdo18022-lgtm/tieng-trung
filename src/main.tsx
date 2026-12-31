import { createRoot } from 'react-dom/client';
import './style.css';
import { App } from './App';
import { loadCore } from './lib/data';
import { buildUnits, ensurePlan } from './lib/plan';
import { registerSw } from './lib/offline';
const root = createRoot(document.getElementById('root')!);
loadCore().then(() => { buildUnits(); ensurePlan(); root.render(<App />); registerSw(); }).catch(() => root.render(<div style={{ padding: 40, maxWidth: 520, margin: '10vh auto' }}><h1>Chưa tải được bài học</h1><p style={{ margin: '14px 0 20px' }}>Kiểm tra kết nối mạng rồi thử lại. Tiến độ của bạn vẫn được giữ nguyên.</p><button className="btn p" onClick={() => location.reload()}>Tải lại</button></div>));
