// 1. สร้างกราฟ (Temperature History)
const ctx = document.getElementById('envChart').getContext('2d');

const chart = new Chart(ctx, {
    type: 'line',
    data: {
        labels: Array(20).fill(''), // เก็บประวัติ 20 จุดล่าสุด
        datasets: [{
            label: 'Temperature (°C)',
            data: Array(20).fill(null),
            borderColor: '#e67e22', // สีส้ม
            backgroundColor: 'rgba(230, 126, 34, 0.1)',
            borderWidth: 3,
            tension: 0.4,
            fill: true
        }]
    },
    options: {
        scales: {
            y: { 
                beginAtZero: false,
                grid: { color: '#f0f0f0' }
            }
        }
    }
});

function updateUI(t, h, p) {
    // อัปเดตตัวเลขในการ์ด
    document.getElementById('val-temp').innerText = t.toFixed(1);
    document.getElementById('val-hum').innerText = h.toFixed(1);
    document.getElementById('val-pres').innerText = p.toFixed(0);

    // อัปเดตกราฟ (ดันข้อมูลใหม่เข้า)
    chart.data.datasets[0].data.shift();
    chart.data.datasets[0].data.push(t);
    chart.update();
}

// 2. ระบบเชื่อมต่อ USB
async function connectSerial() {
    try {
        const port = await navigator.serial.requestPort();
        await port.open({ baudRate: 115200 });
        
        document.getElementById('status-text').innerText = "● Online";
        document.getElementById('status-text').style.color = "#2ecc71";

        const textDecoder = new TextDecoderStream();
        port.readable.pipeTo(textDecoder.writable);
        const reader = textDecoder.readable.getReader();
        
        let buffer = "";
        while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            if (value) {
                buffer += value;
                const lines = buffer.split('\n');
                buffer = lines.pop();
                
                for (const line of lines) {
                    const cleanLine = line.trim();
                    // ตรวจจับแพทเทิร์น >ENV:temp,hum,pres
                    if (cleanLine.startsWith(">ENV:")) {
                        const dataPart = cleanLine.split(':')[1]; // ตัดเอาหลังเครื่องหมาย :
                        const values = dataPart.split(',');       // แยกด้วยเครื่องหมาย ,
                        
                        if (values.length === 3) {
                            const t = parseFloat(values[0]);
                            const h = parseFloat(values[1]);
                            const p = parseFloat(values[2]);
                            
                            if (!isNaN(t) && !isNaN(h) && !isNaN(p)) {
                                updateUI(t, h, p);
                            }
                        }
                    }
                }
            }
        }
    } catch (e) {
        console.error(e);
        alert("Connection Failed");
    }
}
