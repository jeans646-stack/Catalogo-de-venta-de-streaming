/*
 * Lógica del catálogo para JASS DESING.
 * Este archivo contiene toda la interacción de la interfaz: manejo del
 * menú lateral, filtros, búsqueda, ordenación, apertura de modales de
 * detalles y enlaces de compra por WhatsApp. Todo se ejecuta una vez
 * cargado el DOM para asegurar que los elementos existen antes de
 * asociar los eventos.
 */

document.addEventListener('DOMContentLoaded', () => {
  // Elementos de la barra lateral
  const sidebarNav = document.getElementById('sidebarNav');
  const menuToggle = document.getElementById('menuToggle');
  const sidebarClose = document.getElementById('sidebarClose');

  // Mostrar/Ocultar menú lateral en móviles
  if (menuToggle) {
    menuToggle.addEventListener('click', () => {
      sidebarNav.classList.add('open');
    });
  }
  if (sidebarClose) {
    sidebarClose.addEventListener('click', () => {
      sidebarNav.classList.remove('open');
    });
  }

  // Filtros y búsqueda
  const searchInput = document.getElementById('searchInput');
  const searchClear = document.getElementById('searchClear');
  const filterTabs = document.querySelectorAll('.filter-tab');
  const sortSelect = document.getElementById('sortSelect');
  const productsGrid = document.getElementById('productsGrid');
  const resultsCount = document.getElementById('resultsCount');
  const noResultsDiv = document.getElementById('noResults');
  const showAllBtn = document.getElementById('showAllBtn');

  // Elementos para el menú de opciones y el acceso de administrador
  const optionsToggle = document.getElementById('optionsToggle');
  const optionsMenu = document.getElementById('optionsMenu');
  const adminBtn = document.getElementById('adminBtn');
  const adminModal = document.getElementById('adminModal');

  // Mostrar/Ocultar menú de opciones
  if (optionsToggle && optionsMenu) {
    optionsToggle.addEventListener('click', e => {
      e.preventDefault();
      optionsMenu.classList.toggle('open');
    });
  }

  // Abrir modal de administrador
  if (adminBtn && adminModal) {
    adminBtn.addEventListener('click', e => {
      e.preventDefault();
      adminModal.classList.add('open');
      adminModal.setAttribute('aria-hidden', 'false');
    });
  }

  // Elementos del menú lateral de categorías
  const sidebarMenuItems = document.querySelectorAll('.sidebar-menu .menu-item');

  // Recopilamos todas las tarjetas de producto en una lista para ordenar
  let productCards = Array.from(productsGrid.getElementsByClassName('catalog-product-card'));

  /* ====================
   * Administración
   * ====================
   * Configuramos el panel de administración para permitir login simple y
   * la edición de precios e imágenes sin tocar el código. Se define un
   * usuario y contraseña básicos (admin/1234). Tras iniciar sesión,
   * se despliega el panel con un selector de productos y campos para
   * actualizar su precio y la URL de la imagen principal.
   */
  const adminLoginForm = document.getElementById('adminLoginForm');
  const adminPanel = document.getElementById('adminPanel');
  const productSelect = document.getElementById('productSelect');
  const productPriceInput = document.getElementById('productPrice');
  const productImageInput = document.getElementById('productImage');
  const saveProductChangesBtn = document.getElementById('saveProductChanges');

  /**
   * Rellena el selector de productos con las tarjetas disponibles.
   */
  function populateProductSelect() {
    if (!productSelect) return;
    productSelect.innerHTML = '';
    productCards.forEach(card => {
      const name = card.getAttribute('data-name');
      const id = card.getAttribute('data-product-id');
      const option = document.createElement('option');
      option.value = id;
      option.textContent = name || `Producto ${id}`;
      productSelect.appendChild(option);
    });
    // Seleccionamos el primer producto por defecto
    if (productSelect.options.length > 0) {
      productSelect.selectedIndex = 0;
      // Disparamos cambio para cargar datos
      const event = new Event('change');
      productSelect.dispatchEvent(event);
    }
  }

  // Manejo del formulario de login de administrador
  if (adminLoginForm) {
    adminLoginForm.addEventListener('submit', e => {
      e.preventDefault();
      const user = document.getElementById('adminUser').value;
      const pass = document.getElementById('adminPass').value;
      // Credenciales básicas: admin / 1234
      if (user === 'jean sanchez' && pass === '210678') {
        // Ocultamos el formulario y mostramos el panel
        adminLoginForm.style.display = 'none';
        if (adminPanel) adminPanel.style.display = 'block';
        populateProductSelect();
      } else {
        alert('Credenciales incorrectas');
      }
    });
  }

  // Cuando se selecciona un producto en el panel, cargamos sus datos
  if (productSelect) {
    productSelect.addEventListener('change', () => {
      const selectedId = productSelect.value;
      const card = productCards.find(c => c.getAttribute('data-product-id') === selectedId);
      if (card) {
        const price = parseFloat(card.getAttribute('data-price'));
        const firstImg = card.querySelector('.product-image-wrapper img');
        const imgSrc = firstImg ? firstImg.getAttribute('src') : '';
        if (!isNaN(price) && productPriceInput) {
          productPriceInput.value = price;
        }
        if (productImageInput) {
          productImageInput.value = imgSrc;
        }
      }
    });
  }

  // Guardar cambios en el producto
  if (saveProductChangesBtn) {
    saveProductChangesBtn.addEventListener('click', () => {
      const selectedId = productSelect ? productSelect.value : null;
      const newPrice = parseFloat(productPriceInput ? productPriceInput.value : '');
      const newImage = productImageInput ? productImageInput.value.trim() : '';
      if (!selectedId) {
        alert('Seleccione un producto');
        return;
      }
      const card = productCards.find(c => c.getAttribute('data-product-id') === selectedId);
      if (!card) {
        alert('Producto no encontrado');
        return;
      }
      // Actualizamos precio
      if (!isNaN(newPrice)) {
        card.setAttribute('data-price', newPrice.toFixed(2));
        const priceMain = card.querySelector('.price-main');
        if (priceMain) {
          // Formateo básico de precio con separador de miles
          const formatted = newPrice.toLocaleString('es-CO', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
          });
          priceMain.textContent = `$ ${formatted}`;
        }
      }
      // Actualizamos imagen principal
      if (newImage) {
        const firstImg = card.querySelector('.product-image-wrapper img');
        if (firstImg) {
          firstImg.setAttribute('src', newImage);
        }
        // Actualizamos la primera imagen del carrusel de datos extra si existe
        const extraImg = card.querySelector('.carousel-data img');
        if (extraImg) {
          extraImg.setAttribute('src', newImage);
        }
      }
      alert('Producto actualizado');
    });
  }

  /**
   * Aplica los filtros de búsqueda y categoría a las tarjetas de producto.
   */
  function applyFilters() {
    const searchTerm = (searchInput?.value || '').trim().toLowerCase();
    const activeTab = document.querySelector('.filter-tab.active');
    const categoryFilter = activeTab ? activeTab.getAttribute('data-category') : 'all';

    let visibleCount = 0;
    productCards.forEach(card => {
      const name = card.getAttribute('data-name')?.toLowerCase() || '';
      const category = card.getAttribute('data-category') || '';
      const description =
        card.querySelector('.product-description')?.textContent.toLowerCase() || '';

      const matchesCategory = categoryFilter === 'all' || category === categoryFilter;
      const matchesSearch = !searchTerm || name.includes(searchTerm) || description.includes(searchTerm);

      if (matchesCategory && matchesSearch) {
        card.style.display = '';
        visibleCount++;
      } else {
        card.style.display = 'none';
      }
    });

    // Actualizamos el contador de resultados
    if (resultsCount) {
      const plural = visibleCount !== 1;
      resultsCount.textContent = `Mostrando ${visibleCount} producto${plural ? 's' : ''}`;
    }

    // Mostramos u ocultamos el mensaje de «no resultados»
    if (noResultsDiv) {
      noResultsDiv.hidden = visibleCount !== 0;
    }
  }

  /**
   * Ordena las tarjetas según el criterio seleccionado.
   */
  function applySort() {
    const sortValue = sortSelect?.value || 'default';
    // Clonamos la lista para no modificar el array original al ordenar
    const sorted = [...productCards];
    switch (sortValue) {
      case 'price-low':
        sorted.sort(
          (a, b) => parseFloat(a.getAttribute('data-price')) - parseFloat(b.getAttribute('data-price'))
        );
        break;
      case 'price-high':
        sorted.sort(
          (a, b) => parseFloat(b.getAttribute('data-price')) - parseFloat(a.getAttribute('data-price'))
        );
        break;
      case 'name':
        sorted.sort((a, b) =>
          (a.getAttribute('data-name') || '').localeCompare(b.getAttribute('data-name') || '')
        );
        break;
      default:
        // Orden original: por id
        sorted.sort(
          (a, b) => parseInt(a.getAttribute('data-product-id')) - parseInt(b.getAttribute('data-product-id'))
        );
    }
    // Reordenamos en el DOM
    sorted.forEach(card => productsGrid.appendChild(card));
    // Actualizamos referencia
    productCards = sorted;
  }

  // Eventos de búsqueda
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      applyFilters();
    });
  }
  if (searchClear) {
    searchClear.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      applyFilters();
    });
  }

  // Botón para volver a mostrar todo
  if (showAllBtn) {
    showAllBtn.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      filterTabs.forEach(tab => tab.classList.remove('active'));
      const allTab = document.querySelector('.filter-tab[data-category=\"all\"]');
      if (allTab) allTab.classList.add('active');
      applyFilters();
    });
  }

  // Manejo de clics en el menú lateral. Al seleccionar una categoría en la
  // barra lateral, se activará la pestaña de filtro correspondiente y se
  // aplicarán los filtros. Además, se cierra el menú en dispositivos móviles.
  sidebarMenuItems.forEach(item => {
    item.addEventListener('click', event => {
      event.preventDefault();
      const category = item.getAttribute('data-category') || 'all';
      // Activar/Desactivar estados en el menú lateral
      sidebarMenuItems.forEach(mi => mi.classList.remove('active'));
      item.classList.add('active');
      // Activar la pestaña de filtro correspondiente
      filterTabs.forEach(tab => tab.classList.remove('active'));
      const tabMatch = document.querySelector(`.filter-tab[data-category=\"${category}\"]`);
      if (tabMatch) tabMatch.classList.add('active');
      // Aplicar filtros
      applyFilters();
      // Cerrar menú lateral en móviles
      if (window.innerWidth < 992) {
        sidebarNav.classList.remove('open');
      }
    });
  });
  // Eventos de filtros por categoría
  filterTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      // Activamos solo la pestaña pulsada
      filterTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      // Aplicamos filtros
      applyFilters();
    });
  });

  // Evento de ordenación
  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      applySort();
    });
  }

  /**
   * Abre la ventana modal con los detalles de un producto.
   * @param {HTMLElement} card La tarjeta de producto que se va a visualizar.
   */
  function openQuickViewCard(card) {
    const modal = document.getElementById('quickViewModal');
    if (!modal || !card) return;
    const titleEl = modal.querySelector('.modal-title');
    const priceEl = modal.querySelector('.modal-price');
    const descriptionEl = modal.querySelector('.modal-description');
    const slidesContainer = modal.querySelector('.modal-slides');

    // Extraemos datos del producto
    const title = card.querySelector('.product-title')?.textContent || '';
    const price = card.querySelector('.price-main')?.textContent || '';
    const description =
      card.querySelector('.product-description')?.textContent || '';
    const extra = card.querySelector('.carousel-data');
    const images = [];
    if (extra) {
      extra.querySelectorAll('img').forEach(img => {
        const src = img.getAttribute('src');
        if (src) images.push(src);
      });
    }
    // Si no hay imágenes extra, tomamos la principal
    if (images.length === 0) {
      const mainImg = card.querySelector('.product-image-wrapper img');
      if (mainImg) images.push(mainImg.getAttribute('src'));
    }
    // Rellenamos el modal
    if (titleEl) titleEl.textContent = title;
    if (priceEl) priceEl.textContent = price;
    if (descriptionEl) descriptionEl.textContent = description;
    if (slidesContainer) {
      slidesContainer.innerHTML = images
        .map(
          (src, idx) =>
            `<img src=\"${src}\" alt=\"${title} imagen ${idx + 1}\" class=\"modal-slide${idx === 0 ? ' active' : ''}\">`
        )
        .join('');
    }
    // Mostrar el modal
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
  }

  /**
   * Cierra la ventana modal de detalles.
   */
  window.closeQuickView = function () {
    const modal = document.getElementById('quickViewModal');
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }
  };

  /**
   * Gestiona los clics globales para acciones de tarjetas y modal.
   */
  document.addEventListener('click', event => {
    const target = event.target;
    // Abrir modal desde botones view
    if (target.closest('.view-btn')) {
      event.preventDefault();
      const btn = target.closest('.view-btn');
      const id = btn.getAttribute('data-id');
      const card = productCards.find(c => c.getAttribute('data-product-id') === id);
      openQuickViewCard(card);
      return;
    }
    // Comprar por WhatsApp
    if (target.closest('.buy-btn')) {
      event.preventDefault();
      const btn = target.closest('.buy-btn');
      const name = btn.getAttribute('data-name');
      const price = btn.getAttribute('data-price');
      const phone = btn.getAttribute('data-phone');
      contactWhatsApp(name, price, phone);
      return;
    }
    // Navegación en el modal
    if (target.classList.contains('modal-prev') || target.closest('.modal-prev')) {
      const modal = document.getElementById('quickViewModal');
      const slides = modal.querySelectorAll('.modal-slide');
      let index = Array.from(slides).findIndex(slide => slide.classList.contains('active'));
      index = (index - 1 + slides.length) % slides.length;
      slides.forEach(slide => slide.classList.remove('active'));
      slides[index].classList.add('active');
      return;
    }
    if (target.classList.contains('modal-next') || target.closest('.modal-next')) {
      const modal = document.getElementById('quickViewModal');
      const slides = modal.querySelectorAll('.modal-slide');
      let index = Array.from(slides).findIndex(slide => slide.classList.contains('active'));
      index = (index + 1) % slides.length;
      slides.forEach(slide => slide.classList.remove('active'));
      slides[index].classList.add('active');
      return;
    }
    // Cerrar los modales al clicar fuera del contenido
    if (target.classList.contains('modal-overlay')) {
      // Si es el modal de vista rápida
      if (target.id === 'quickViewModal') {
        closeQuickView();
      } else if (target.id === 'adminModal') {
        // Si es el modal de administrador
        closeAdminModal();
      }
      return;
    }
  });

  /**
   * Abre un chat de WhatsApp con un mensaje predefinido.
   * @param {string} name Nombre del producto
   * @param {string} price Precio a mostrar
   * @param {string} phone Número de WhatsApp
   */
  window.contactWhatsApp = function (name, price, phone) {
    const cleanedPhone = (phone || '').replace(/[^\d]/g, '');
    const message = encodeURIComponent(
      `Hola, estoy interesado en el producto ${name} (${price}). ¿Podrías darme más información?`
    );
    const url = `https://wa.me/${cleanedPhone}?text=${message}`;
    window.open(url, '_blank');
  };

  /**
   * Cierra la ventana modal del administrador.
   */
  window.closeAdminModal = function () {
    const modal = document.getElementById('adminModal');
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }
  };

  // Inicializamos AOS para animaciones
  if (typeof AOS !== 'undefined') {
    AOS.init({
      duration: 800,
      once: true
    });
  }

  // Ejecutamos los filtros iniciales
  applyFilters();
});
