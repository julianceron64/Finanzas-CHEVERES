// ─── Registro del Service Worker ───────────────────────────────────────────
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js')
    .then(() => console.log('Service Worker registrado correctamente'))
    .catch(err => console.error('Error al registrar el Service Worker:', err));
}

// ─── Variables y referencias al DOM ────────────────────────────────────────
const btnPresupuesto = document.getElementById('btnPresupuesto');
const btnAgregar = document.getElementById('btnAgregar');
const listaGastos = document.getElementById('listaGastos');

let gastos = JSON.parse(localStorage.getItem('gastos')) || [];
let presupuesto = parseFloat(localStorage.getItem('presupuesto')) || 0;

// ─── Formateo de inputs ────────────────────────────────────────────────────
document.getElementById('presupuesto').addEventListener('input', function (e) {
  let value = e.target.value.replace(/[^\d]/g, '');
  e.target.value = value.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
});

document.getElementById('monto').addEventListener('input', function (e) {
  let value = e.target.value.replace(/[^\d,]/g, '');
  let parts = value.split(',');
  if (parts.length > 2) parts = [parts[0], parts.slice(1).join('')];
  if (parts[0]) parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  e.target.value = parts.join(',');
});

// ─── Guardar presupuesto ────────────────────────────────────────────────────
btnPresupuesto.addEventListener('click', () => {
  const valor = parseFloat(document.getElementById('presupuesto').value.replace(/\./g, '').replace(',', '.'));
  if (isNaN(valor) || valor <= 0) {
    alert('Ingresa un presupuesto válido');
    return;
  }
  presupuesto = valor;
  localStorage.setItem('presupuesto', presupuesto);
  actualizarUI();
});

// ─── Agregar gasto ──────────────────────────────────────────────────────────
btnAgregar.addEventListener('click', () => {
  const descripcion = document.getElementById('descripcion').value.trim();
  const monto = parseFloat(document.getElementById('monto').value.replace(/\./g, '').replace(',', '.'));
  const categoria = document.getElementById('categoria').value;
  const errorGasto = document.getElementById('errorGasto');

  if (!descripcion || isNaN(monto) || monto <= 0 || !categoria) {
    errorGasto.style.display = 'block';
    setTimeout(() => errorGasto.style.display = 'none', 3000);
    return;
  }

  // Calcular el total gastado actual
  const totalGastado = gastos.reduce((acc, g) => acc + g.monto, 0);
  const disponible = presupuesto - totalGastado;

  // Validación: no permitir gasto mayor al presupuesto disponible
  if (monto > disponible) {
    errorGasto.style.display = 'block';
    setTimeout(() => errorGasto.style.display = 'none', 3000);
    return;
  }


  const gasto = {
    id: Date.now(),
    descripcion,
    monto,
    categoria,
    fecha: new Date().toLocaleDateString('es-CO')
  };

  gastos.push(gasto);
  localStorage.setItem('gastos', JSON.stringify(gastos));

  // Limpiar campos
  document.getElementById('descripcion').value = '';
  document.getElementById('monto').value = '';
  document.getElementById('categoria').value = '';

  actualizarUI();
});

// ─── Eliminar gasto ─────────────────────────────────────────────────────────
function eliminarGasto(id) {
  gastos = gastos.filter(g => g.id !== id);
  localStorage.setItem('gastos', JSON.stringify(gastos));
  actualizarUI();
}

// ─── Actualizar toda la interfaz ────────────────────────────────────────────
function actualizarUI() {
  const total = gastos.reduce((acc, g) => acc + g.monto, 0);

  document.getElementById('presupuestoActual').textContent = `$${presupuesto.toLocaleString()}`;
  document.getElementById('totalGastado').textContent = `$${total.toLocaleString()}`;
  document.getElementById('disponible').textContent = `$${(presupuesto - total).toLocaleString()}`;

  // Renderizar lista
  listaGastos.innerHTML = '';
  gastos.forEach(g => {
    const item = document.createElement('li');
    item.classList.add('list-group-item');
    item.innerHTML = `
      <div>
        <strong>${g.descripcion}</strong>
        <span class="badge-categoria ml-2">${g.categoria}</span>
        <small class="text-muted ml-2">${g.fecha}</small>
      </div>
      <div>
        <strong>$${g.monto.toLocaleString()}</strong>
        <button class="btn-eliminar ml-3" onclick="eliminarGasto(${g.id})">🗑️</button>
      </div>
    `;
    listaGastos.appendChild(item);
  });

  actualizarGrafico(total);
}

// ─── Gráfico ────────────────────────────────────────────────────────────────
let graficoInstance = null;

function actualizarGrafico(totalGastado) {
  const ctx = document.getElementById('grafico').getContext('2d');
  const disponible = Math.max(presupuesto - totalGastado, 0);

  if (graficoInstance) graficoInstance.destroy();

  graficoInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['Presupuesto', 'Gastado', 'Disponible'],
      datasets: [{
        label: 'Resumen financiero ($)',
        data: [presupuesto, totalGastado, disponible],
        backgroundColor: ['#2980b9', '#e74c3c', '#27ae60']
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } }
    }
  });
}

// ─── Cargar datos al iniciar ────────────────────────────────────────────────
actualizarUI();
