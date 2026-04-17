// Aplikasi Pencatat Pengeluaran — menyimpan & menampilkan transaksi
// BAGIAN 1: PENYIMPANAN DATA (localStorage)
// Baca transaksi yang tersimpan di browser
function loadTransactions() {
  var saved = localStorage.getItem('transactions');
  if (saved) {
    return JSON.parse(saved);
  } else {
    return [];
  }
}

// Simpan transaksi ke browser
function saveTransactions(transactions) {
  localStorage.setItem('transactions', JSON.stringify(transactions));
}

// Muat data saat halaman dibuka
var transactions = loadTransactions();

// BAGIAN 2: SETUP GRAFIK PIE (Chart.js)
// Ambil elemen canvas untuk menggambar grafik
var ctx = document.getElementById('spendingChart').getContext('2d');

// Buat grafik pie — datanya diisi ulang tiap ada perubahan
var spendingChart = new Chart(ctx, {
  type: 'pie',
  data: {
    labels: ['Makanan', 'Transportasi', 'Hiburan'],
    datasets: [{
      data: [0, 0, 0],
      backgroundColor: [
        '#4caf50',   // Makanan — hijau
        '#2196f3',   // Transportasi — biru
        '#ff9800',   // Hiburan — oranye
      ],
      borderColor: '#ffffff',
      borderWidth: 2,
    }]
  },
  options: {
    responsive: true,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          font: { size: 11, family: 'Inter' },
          padding: 12,
          usePointStyle: true,
          pointStyleWidth: 8,
        }
      },
      tooltip: {
        callbacks: {
          // Tampilkan angka dalam format Rupiah di tooltip
          label: function(context) {
            return ' Rp ' + Number(context.parsed).toLocaleString('id-ID');
          }
        }
      }
    }
  }
});

// BAGIAN 3: FUNGSI PEMBANTU (utilities)
// Format angka menjadi Rupiah — contoh: 14000 → "Rp 14.000"
function formatRupiah(num) {
  return 'Rp ' + Number(num).toLocaleString('id-ID');
}

// Buat ID unik berdasarkan waktu saat ini
function generateId() {
  return Date.now().toString();
}

// Tampilkan kotak error merah
function showError(message) {
  var box = document.getElementById('errorBox');
  box.textContent = message;
  box.classList.add('visible');
}

// Sembunyikan kotak error
function hideError() {
  document.getElementById('errorBox').classList.remove('visible');
}

// Cegah injeksi HTML dari teks yang diketik pengguna
function escapeHtml(text) {
  var div = document.createElement('div');
  div.appendChild(document.createTextNode(text));
  return div.innerHTML;
}

// BAGIAN 4: FUNGSI UTAMA (tambah, hapus, refresh)
// Tambah transaksi baru dari form
function addTransaction() {
  var name     = document.getElementById('itemName').value.trim();
  var amount   = document.getElementById('amount').value.trim();
  var category = document.getElementById('category').value;

  // Validasi: semua kolom harus diisi
  if (!name || !amount || !category) {
    showError('Harap isi semua kolom!');
    return;
  }

  // Validasi: jumlah harus angka positif
  if (isNaN(amount) || Number(amount) <= 0) {
    showError('Jumlah harus berupa angka positif!');
    return;
  }

  hideError();

  // Buat objek transaksi baru
  var newTransaction = {
    id:       generateId(),
    name:     name,
    amount:   Number(amount),
    category: category,
  };

  // Simpan dan perbarui tampilan
  transactions.push(newTransaction);
  saveTransactions(transactions);
  refreshDisplay();

  // Kosongkan form
  document.getElementById('itemName').value  = '';
  document.getElementById('amount').value    = '';
  document.getElementById('category').value  = '';
}

// Hapus transaksi berdasarkan id
function deleteTransaction(id) {
  transactions = transactions.filter(function(t) {
    return t.id !== id;
  });

  saveTransactions(transactions);
  refreshDisplay();
}

// Perbarui semua bagian tampilan sekaligus
function refreshDisplay() {
  updateBalance();
  updateTransactionList();
  updateChart();
}


// BAGIAN 5: FUNGSI UPDATE TAMPILAN
// Hitung total dan tampilkan sebagai saldo
function updateBalance() {
  var total = transactions.reduce(function(sum, t) {
    return sum + t.amount;
  }, 0);

  document.getElementById('totalBalance').textContent = formatRupiah(total);
}

// Bangun ulang daftar transaksi di halaman
function updateTransactionList() {
  var listEl  = document.getElementById('transactionList');
  var emptyEl = document.getElementById('listEmpty');

  if (transactions.length === 0) {
    listEl.innerHTML = '';
    emptyEl.style.display = 'block';
    return;
  }

  emptyEl.style.display = 'none';

  // Tampilkan transaksi terbaru di atas
  var reversed = transactions.slice().reverse();

  var html = '';
  for (var i = 0; i < reversed.length; i++) {
    var t = reversed[i];

    html += '<div class="transaction-item">';
    html +=   '<div class="item-info">';
    html +=     '<div class="item-name">' + escapeHtml(t.name) + '</div>';
    html +=     '<div class="item-amount">' + formatRupiah(t.amount) + '</div>';
    html +=     '<div class="item-category">' + t.category + '</div>';
    html +=   '</div>';
    html +=   '<button class="btn-delete" onclick="deleteTransaction(\'' + t.id + '\')">Hapus</button>';
    html += '</div>';
  }

  listEl.innerHTML = html;
}

// Hitung total per kategori dan perbarui grafik pie
function updateChart() {
  var emptyMsg = document.getElementById('chartEmpty');

  if (transactions.length === 0) {
    spendingChart.data.datasets[0].data = [0, 0, 0];
    spendingChart.update();
    emptyMsg.style.display = 'block';
    return;
  }

  emptyMsg.style.display = 'none';

  // Jumlahkan per kategori
  var makanan = 0, transportasi = 0, hiburan = 0;

  for (var i = 0; i < transactions.length; i++) {
    var t = transactions[i];
    if (t.category === 'Food')      makanan       += t.amount;
    if (t.category === 'Transport') transportasi  += t.amount;
    if (t.category === 'Fun')       hiburan       += t.amount;
  }

  // Kirim data baru ke grafik dan render ulang
  spendingChart.data.datasets[0].data = [makanan, transportasi, hiburan];
  spendingChart.update();
}


// BAGIAN 6: INISIALISASI — jalankan saat halaman pertama dibuka
refreshDisplay();

// Tekan Enter di input nama/jumlah untuk submit
document.getElementById('itemName').addEventListener('keydown', function(e) {
  if (e.key === 'Enter') addTransaction();
});
document.getElementById('amount').addEventListener('keydown', function(e) {
  if (e.key === 'Enter') addTransaction();
});