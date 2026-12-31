const domains = [
      "Respect for Tissue",
      "Time and Motion",
      "Instrument Handling",
      "Knowledge of Instruments",
      "Flow of Operation",
      "Use of Assistants / Environment",
      "Knowledge of Specific Procedure"
    ];
    const container = document.getElementById("domains");
    const values = domains.map(() => 4);

    function render() {
      const sum = values.reduce((a, b) => a + b, 0);
      document.getElementById("total").textContent = sum;
      const badge = document.getElementById("status");
      if (sum >= 28) {
        badge.textContent = "PASS";
        badge.className = "badge pass";
      } else {
        badge.textContent = "REMEDIATE";
        badge.className = "badge fail";
      }
    }

    domains.forEach((d, i) => {
      const row = document.createElement("div");
      row.className = "row";
      row.innerHTML = `<span>${d}</span><div><input type="range" min="1" max="5" value="4" data-idx="${i}"> <strong id="val-${i}">4</strong>/5</div>`;
      container.appendChild(row);
    });

    container.addEventListener("input", (e) => {
      if (e.target.tagName === "INPUT") {
        const idx = Number(e.target.dataset.idx);
        values[idx] = Number(e.target.value);
        document.getElementById(`val-${idx}`).textContent = values[idx];
        render();
      }
    });
render();
