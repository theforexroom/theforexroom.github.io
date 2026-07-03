// Shared UI Utility Functions
// Used by both index.html and admin.html for toast notifications,
// prompt/confirm modals, and page navigation.

function showToast(msg, type = "success") {
    const container = document.getElementById('toast-container');
    if (!container) { alert(msg); return; }
    const toast = document.createElement('div');
    const colors = { success: 'border-green-500', error: 'border-red-500', info: 'border-yellow-500' };

    toast.className = `p-4 card-bg border-l-4 ${colors[type] || 'border-blue-500'} shadow-2xl min-w-[250px] toast-animate pointer-events-auto`;
    toast.innerHTML = `<div class="flex items-center gap-3">
        <i class="fas ${type==='success'?'fa-check-circle text-green-500':(type==='error'?'fa-exclamation-circle text-red-500':'fa-info-circle text-yellow-500')}"></i>
        <div><p class="text-[10px] font-bold uppercase text-gray-400">${type}</p><p class="text-[11px] font-bold">${msg}</p></div>
    </div>`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transition = 'opacity 0.5s ease';
        setTimeout(() => toast.remove(), 500);
    }, 4000);
}

function showPrompt(title, msg, isPrompt = false) {
    return new Promise((resolve) => {
        const modal = document.getElementById('prompt-modal');
        const input = document.getElementById('prompt-input');
        if (!modal) { resolve(isPrompt ? prompt(msg) : confirm(msg)); return; }
        document.getElementById('prompt-title').innerText = title;
        document.getElementById('prompt-msg').innerText = msg;
        input.classList.toggle('hidden', !isPrompt);
        input.value = "";
        modal.classList.remove('hidden');
        const cleanup = (val) => { modal.classList.add('hidden'); resolve(val); };
        document.getElementById('prompt-confirm').onclick = () => cleanup(isPrompt ? input.value : true);
        document.getElementById('prompt-cancel').onclick = () => cleanup(null);
    });
}
