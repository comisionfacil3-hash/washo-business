// frontend/src/pages/client/Settings.jsx
export default function Settings() {
  return (
    <div className="min-h-screen bg-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-gradient-to-br from-slate-800/60 to-slate-800/30 rounded-xl p-12 border border-slate-700/50 text-center">
          <div className="text-6xl mb-4">⚙️</div>
          <h1 className="text-3xl font-bold text-slate-100 mb-4">
            Configuración
          </h1>
          <p className="text-slate-400 mb-6">
            Esta funcionalidad estará disponible en la siguiente fase
          </p>
          <a
            href="/dashboard"
            className="inline-block px-6 py-3 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition-all"
          >
            Volver al Dashboard
          </a>
        </div>
      </div>
    </div>
  );
}