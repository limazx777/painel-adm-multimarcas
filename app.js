import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { 
    getFirestore, 
    collection, 
    addDoc, 
    onSnapshot, 
    doc, 
    updateDoc, 
    deleteDoc,
    serverTimestamp 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Inicializa o Firebase usando a config global do firebase-config.js
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

let products = [];

// Escuta as mudanças no Firestore em tempo real (Sincroniza a tabela automaticamente)
onSnapshot(collection(db, "products"), (snapshot) => {
    products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    renderTable();
});

const productTableBody = document.getElementById('productTableBody');
const productForm = document.getElementById('productForm');
const productModal = document.getElementById('productModal');
const btnOpenModal = document.getElementById('btnOpenModal');
const btnCloseModal = document.getElementById('btnCloseModal');
const searchInput = document.getElementById('searchProduct');
const categorySelect = document.getElementById('productCategory');
const clothingFields = document.getElementById('clothingFields');

// Lógica para esconder/mostrar campos de roupas baseado na categoria
categorySelect.onchange = () => {
    if (categorySelect.value === 'Pods') {
        clothingFields.style.display = 'none';
        document.getElementById('productColor').value = '';
        document.getElementById('productSize').value = '';
    } else {
        clothingFields.style.display = 'grid';
    }
};

// Função para renderizar a tabela
function renderTable(data = products) {
    productTableBody.innerHTML = '';
    data.forEach(product => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><img src="${product.image || 'https://via.placeholder.com/40'}" class="product-img"></td>
            <td>
                ${product.name}
                <span class="product-details">${product.color || '-'} | ${product.size || '-'}</span>
            </td>
            <td><span class="badge badge-${(product.category || 'default').toLowerCase()}">${product.category || 'N/A'}</span></td>
            <td>R$ ${parseFloat(product.price || 0).toFixed(2)}</td>
            <td>${product.stock} un</td>
            <td>
                <div style="display: flex; gap: 10px;">
                    <button onclick="editProduct('${product.id}')" class="btn-primary" style="padding: 5px 10px; font-size: 12px; width: auto;">Editar</button>
                    <button onclick="deleteProduct('${product.id}')" class="btn-cancel" style="padding: 5px 10px; font-size: 12px; width: auto;">Excluir</button>
                </div>
            </td>
        `;
        productTableBody.appendChild(row);
    });
}

// Abrir e fechar modal
btnOpenModal.onclick = () => {
    productForm.reset();
    document.getElementById('productId').value = '';
    document.getElementById('modalTitle').innerText = 'Adicionar Produto';
    clothingFields.style.display = 'grid'; // Reseta visibilidade ao abrir
    productModal.style.display = 'flex';
};

btnCloseModal.onclick = () => productModal.style.display = 'none';

// Lógica de Cadastro de Produto
productForm.onsubmit = (e) => {
    e.preventDefault();

    const id = document.getElementById('productId').value;
    const fileInput = document.getElementById('productImage');
    const file = fileInput.files[0];

    const productData = {
        name: document.getElementById('productName').value,
        category: document.getElementById('productCategory').value,
        color: document.getElementById('productColor').value,
        size: document.getElementById('productSize').value,
        price: document.getElementById('productPrice').value,
        stock: document.getElementById('productStock').value,
        description: document.getElementById('productDesc').value,
    };

    // Se houver imagem, converte para Base64 para salvar localmente
    if (file) {
        const reader = new FileReader();
        reader.onload = function(event) {
            saveProduct(id, { ...productData, image: event.target.result });
        };
        reader.readAsDataURL(file);
    } else if (id) {
        const existingProduct = products.find(p => p.id == id);
        saveProduct(id, { ...productData, image: existingProduct ? existingProduct.image : '' });
    } else {
        saveProduct(null, { ...productData, image: '' });
    }
};

async function saveProduct(id, data) {
    try {
        if (id) {
            // Modo Edição no Firestore
            await updateDoc(doc(db, "products", id), data);
        } else {
            // Modo Novo Produto: Usando a lógica da sua função solicitada
            await salvarProduto(data);
        }
        productModal.style.display = 'none';
        productForm.reset();
    } catch (error) {
        console.error("Erro ao salvar no Firestore:", error);
        alert("Erro ao salvar o produto no banco de dados.");
    }
}

// A função solicitada adaptada para o seu banco de dados
async function salvarProduto(data) {
    try {
        const docRef = await addDoc(collection(db, "products"), {
            ...data,
            dataCriacao: serverTimestamp() // Usa o timestamp oficial do servidor Firebase
        });
        console.log("Produto salvo com ID: ", docRef.id);
        alert("Peça adicionada com sucesso!");
    } catch (e) {
        console.error("Erro ao adicionar: ", e);
        throw e; // Repassa o erro para o catch principal
    }
}

// Excluir Produto
window.deleteProduct = async (id) => {
    if (confirm('Deseja excluir este produto?')) {
        try {
            await deleteDoc(doc(db, "products", id));
        } catch (error) {
            console.error("Erro ao excluir do Firestore:", error);
        }
    }
};

// Editar Produto
window.editProduct = (id) => {
    const product = products.find(p => p.id === id);
    if (!product) return;

    document.getElementById('modalTitle').innerText = 'Editar Produto';
    document.getElementById('productId').value = product.id;
    document.getElementById('productName').value = product.name;
    document.getElementById('productCategory').value = product.category;
    document.getElementById('productColor').value = product.color || '';
    document.getElementById('productSize').value = product.size || '';
    document.getElementById('productPrice').value = product.price;
    document.getElementById('productStock').value = product.stock;
    document.getElementById('productDesc').value = product.description || '';
    
    categorySelect.onchange(); // Atualiza a visibilidade dos campos de Cor/Tamanho
    productModal.style.display = 'flex';
};

// Busca dinâmica
searchInput.oninput = (e) => {
    const term = e.target.value.toLowerCase();
    const filtered = products.filter(p => 
        p.name.toLowerCase().includes(term) || 
        p.category.toLowerCase().includes(term)
    );
    renderTable(filtered);
};