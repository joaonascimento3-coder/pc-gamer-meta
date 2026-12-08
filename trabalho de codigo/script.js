const CHAVE = "meuPCGamer_v2";

// Recupera os dados novos ou aproveita os dados da versão anterior.
function carregarDados() {
  const salvo = localStorage.getItem(CHAVE);

  if (salvo) {
    try {
      return JSON.parse(salvo);
    } catch (erro) {
      alert("Não foi possível ler os dados salvos.");
    }
  }

  const saldoAntigo = Number(localStorage.getItem("saldo")) || 0;
  let pecasAntigas = [];

  try {
    pecasAntigas = JSON.parse(
      localStorage.getItem("pecas") || "[]"
    );
  } catch (erro) {
    pecasAntigas = [];
  }

  return {
    saldo: saldoAntigo,
    recebido: saldoAntigo,
    gasto: 0,
    pecas: pecasAntigas.map(p => ({
      nome: p.nome,
      preco: Number(p.preco) || 0,
      loja: "",
      link: "",
      comprada: false
    })),
    historico: []
  };
}

let dados = carregarDados();

function dinheiro(valor) {
  return Number(valor).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function salvar() {
  localStorage.setItem(CHAVE, JSON.stringify(dados));
}

function adicionar() {
  const campo = document.getElementById("valor");
  const descricao = document.getElementById("descricao");
  const valor = Number(campo.value);

  if (!Number.isFinite(valor) || valor <= 0) {
    alert("Digite um valor válido!");
    return;
  }

  dados.saldo += valor;
  dados.recebido += valor;

  dados.historico.unshift({
    tipo: "Entrada",
    valor,
    descricao: descricao.value.trim() || "Dinheiro recebido",
    data: new Date().toLocaleString("pt-BR")
  });

  campo.value = "";
  descricao.value = "";

  salvar();
  atualizar();
}

function retirar() {
  const campo = document.getElementById("valor");
  const descricao = document.getElementById("descricao");
  const valor = Number(campo.value);

  if (!Number.isFinite(valor) || valor <= 0) {
    alert("Digite um valor válido!");
    return;
  }

  if (valor > dados.saldo) {
    alert("Você não tem saldo suficiente!");
    return;
  }

  dados.saldo -= valor;
  dados.gasto += valor;

  dados.historico.unshift({
    tipo: "Retirada",
    valor,
    descricao: descricao.value.trim() || "Dinheiro retirado",
    data: new Date().toLocaleString("pt-BR")
  });

  campo.value = "";
  descricao.value = "";

  salvar();
  atualizar();
}

function adicionarPeca() {
  const nome = document.getElementById("peca").value.trim();
  const preco = Number(document.getElementById("preco").value);
  const loja = document.getElementById("loja").value.trim();
  const link = document.getElementById("link").value.trim();

  if (!nome || !Number.isFinite(preco) || preco <= 0) {
    alert("Informe um nome e um preço válido!");
    return;
  }

  if (link) {
    try {
      const endereco = new URL(link);
      if (!["http:", "https:"].includes(endereco.protocol)) {
        throw new Error("Link inválido");
      }
    } catch (erro) {
      alert("Digite um link válido começando com https://");
      return;
    }
  }

  dados.pecas.push({
    nome,
    preco,
    loja,
    link,
    comprada: false
  });

  document.getElementById("peca").value = "";
  document.getElementById("preco").value = "";
  document.getElementById("loja").value = "";
  document.getElementById("link").value = "";

  salvar();
  atualizar();
}

function editarPeca(index) {
  const peca = dados.pecas[index];

  const nome = prompt("Nome da peça:", peca.nome);
  if (nome === null) return;

  const precoTexto = prompt("Preço da peça:", peca.preco);
  if (precoTexto === null) return;

  const preco = Number(precoTexto.replace(",", "."));

  if (!nome.trim() || !Number.isFinite(preco) || preco <= 0) {
    alert("Nome ou preço inválido!");
    return;
  }

  const loja = prompt("Nome da loja:", peca.loja || "");
  if (loja === null) return;

  const link = prompt("Link da loja:", peca.link || "");
  if (link === null) return;

  if (link.trim()) {
    try {
      const endereco = new URL(link.trim());
      if (!["http:", "https:"].includes(endereco.protocol)) {
        throw new Error("Link inválido");
      }
    } catch (erro) {
      alert("Link inválido!");
      return;
    }
  }

  peca.nome = nome.trim();
  peca.preco = preco;
  peca.loja = loja.trim();
  peca.link = link.trim();

  salvar();
  atualizar();
}

function excluirPeca(index) {
  if (!confirm("Deseja excluir esta peça?")) return;

  dados.pecas.splice(index, 1);
  salvar();
  atualizar();
}

function marcarComprada(index) {
  const peca = dados.pecas[index];
  peca.comprada = !peca.comprada;

  salvar();
  atualizar();
}

function atualizar() {
  const total = dados.pecas.reduce(
    (soma, peca) => soma + Number(peca.preco), 0
  );

  const totalComprado = dados.pecas
    .filter(peca => peca.comprada)
    .reduce((soma, peca) => soma + Number(peca.preco), 0);

  const falta = Math.max(0, total - dados.saldo);

  const porcentagem = total > 0
    ? Math.min(100, dados.saldo / total * 100)
    : 0;

  document.getElementById("saldo").textContent =
    dinheiro(dados.saldo);

  document.getElementById("recebido").textContent =
    dinheiro(dados.recebido);

  document.getElementById("gasto").textContent =
    dinheiro(dados.gasto);

  document.getElementById("meta").textContent =
    dinheiro(total);

  document.getElementById("falta").textContent =
    dinheiro(falta);

  document.getElementById("barra").style.width =
    porcentagem + "%";

  document.getElementById("porcentagem").textContent =
    porcentagem.toFixed(1) + "% concluído";

  // Atualiza as barras do gráfico.
  const maior = Math.max(dados.recebido, dados.gasto, totalComprado, 1);

  document.getElementById("graficoRecebido").style.width =
    (dados.recebido / maior * 100) + "%";

  document.getElementById("graficoGasto").style.width =
    (dados.gasto / maior * 100) + "%";

  document.getElementById("graficoComprado").style.width =
    (totalComprado / maior * 100) + "%";

  atualizarPecas();
  atualizarHistorico();
}

function atualizarPecas() {
  const lista = document.getElementById("lista");
  lista.innerHTML = "";

  if (dados.pecas.length === 0) {
    lista.textContent = "Nenhuma peça cadastrada ainda.";
    return;
  }

  dados.pecas.forEach((peca, index) => {
    const item = document.createElement("div");
    item.className = "item";

    const nome = document.createElement("h3");
    nome.textContent = peca.nome;

    const preco = document.createElement("p");
    preco.textContent = dinheiro(peca.preco);

    const status = document.createElement("p");
    status.className = peca.comprada
      ? "status"
      : "status pendente";

    status.textContent = peca.comprada
      ? "✓ Peça comprada"
      : "○ Ainda não comprada";

    item.append(nome, preco, status);

    if (peca.loja) {
      const loja = document.createElement("p");
      loja.textContent = "Loja: " + peca.loja;
      item.appendChild(loja);
    }

    if (peca.link) {
      const link = document.createElement("a");
      link.href = peca.link;
      link.textContent = "Abrir loja";
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.className = "link-loja";
      item.appendChild(link);
    }

    const acoes = document.createElement("div");
    acoes.className = "acoes";

    const comprar = document.createElement("button");
    comprar.className = "comprado";
    comprar.textContent = peca.comprada
      ? "Desmarcar compra"
      : "Marcar comprada";
    comprar.onclick = () => marcarComprada(index);

    const editar = document.createElement("button");
    editar.className = "secundario";
    editar.textContent = "Editar";
    editar.onclick = () => editarPeca(index);

    const excluir = document.createElement("button");
    excluir.className = "vermelho";
    excluir.textContent = "Excluir";
    excluir.onclick = () => excluirPeca(index);

    acoes.append(comprar, editar, excluir);
    item.appendChild(acoes);
    lista.appendChild(item);
  });
}

function atualizarHistorico() {
  const historico = document.getElementById("historico");
  historico.innerHTML = "";

  if (dados.historico.length === 0) {
    historico.textContent = "Nenhuma movimentação registrada.";
    return;
  }

  dados.historico.forEach(movimento => {
    const item = document.createElement("div");
    item.className = "item";

    const titulo = document.createElement("h3");
    titulo.textContent = movimento.tipo;

    const descricao = document.createElement("p");
    descricao.textContent = movimento.descricao;

    const valor = document.createElement("p");
    valor.textContent =
      (movimento.tipo === "Entrada" ? "+ " : "- ") +
      dinheiro(movimento.valor);

    valor.style.color =
      movimento.tipo === "Entrada" ? "#00ff88" : "#ff4545";

    const data = document.createElement("p");
    data.className = "pequeno";
    data.textContent = movimento.data;

    item.append(titulo, descricao, valor, data);
    historico.appendChild(item);
  });
}

salvar();
atualizar();
