(() => {
  const phone = window.galleryContact;
  const link = document.getElementById('galleryPhone');
  if (!link || !/^\+91[6-9]\d{9}$/.test(phone || '')) return;
  const digits = phone.slice(3);
  link.href = 'tel:' + phone;
  link.textContent = '+91 ' + digits.slice(0, 5) + ' ' + digits.slice(5);
  link.hidden = false;
})();
