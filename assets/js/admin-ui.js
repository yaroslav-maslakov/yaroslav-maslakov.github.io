(() => {
  const ensureDialog = () => {
    let dialog = document.getElementById('adminMessageDialog');
    if (dialog) return dialog;
    dialog = document.createElement('dialog');
    dialog.id = 'adminMessageDialog';
    dialog.className = 'admin-message-dialog';
    dialog.innerHTML = '<div class="admin-message-dialog__mark" aria-hidden="true">!</div><h2 class="admin-message-dialog__title">Повідомлення</h2><div class="admin-message-dialog__body"></div><div class="admin-message-dialog__actions"><button type="button" class="admin-button admin-button-primary">ЗРОЗУМІЛО</button></div>';
    document.body.appendChild(dialog);
    dialog.querySelector('button').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    return dialog;
  };
  const nativeAlert = window.alert.bind(window);
  window.alert = message => {
    try {
      const dialog = ensureDialog();
      dialog.querySelector('.admin-message-dialog__title').textContent = 'Повідомлення';
      dialog.querySelector('.admin-message-dialog__body').textContent = String(message ?? '');
      const actions = dialog.querySelector('.admin-message-dialog__actions');
      actions.innerHTML = '<button type="button" class="admin-button admin-button-primary">ЗРОЗУМІЛО</button>';
      actions.querySelector('button').addEventListener('click', () => dialog.close());
      if (!dialog.open) dialog.showModal();
    } catch (error) { nativeAlert(message); }
  };
  window.AdminUI = window.AdminUI || {};
  window.AdminUI.confirm = message => new Promise(resolve => {
    const dialog = ensureDialog();
    const actions = dialog.querySelector('.admin-message-dialog__actions');
    actions.innerHTML = '<button type="button" class="admin-button">СКАСУВАТИ</button><button type="button" class="admin-button admin-button-primary">ПІДТВЕРДИТИ</button>';
    dialog.querySelector('.admin-message-dialog__title').textContent = 'Підтвердження дії';
    dialog.querySelector('.admin-message-dialog__body').textContent = String(message ?? '');
    const [cancel, accept] = actions.querySelectorAll('button');
    const finish = value => { dialog.close(); resolve(value); };
    cancel.onclick = () => finish(false);
    accept.onclick = () => finish(true);
    dialog.addEventListener('close', () => resolve(false), {once:true});
    if (!dialog.open) dialog.showModal();
  });
  const markInvalid = field => {
    field.classList.add('admin-field-invalid');
    field.setAttribute('aria-invalid','true');
  };
  const clearInvalid = field => {
    field.classList.remove('admin-field-invalid');
    field.removeAttribute('aria-invalid');
  };
  document.addEventListener('input', event => {
    if (event.target.matches('input,select,textarea')) clearInvalid(event.target);
  });
  document.addEventListener('change', event => {
    if (event.target.matches('input,select,textarea')) clearInvalid(event.target);
  });
  document.addEventListener('invalid', event => markInvalid(event.target), true);
  const validate = form => {
    const fields = [...form.querySelectorAll('input[required],select[required],textarea[required]')];
    let first = null;
    fields.forEach(field => {
      if (!field.checkValidity()) { markInvalid(field); first ||= field; }
      else clearInvalid(field);
    });
    if (first) { first.focus({preventScroll:true}); first.scrollIntoView({behavior:'smooth',block:'center'}); }
    return !first;
  };
  document.addEventListener('click', event => {
    const button = event.target.closest('#savePublicationButton, .edit-save-button, #saveButton, #saveMaterial');
    if (!button) return;
    const form = button.closest('form') || button.closest('.admin-form') || document.getElementById('publicationForm');
    if (form && !validate(form)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      window.alert('Будь ласка, заповніть усі обов’язкові поля, позначені зірочкою.');
    }
  }, true);
  document.addEventListener('submit', event => {
    if (event.target.matches('form') && !validate(event.target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      window.alert('Будь ласка, заповніть усі обов’язкові поля, позначені зірочкою.');
    }
  }, true);
})();
