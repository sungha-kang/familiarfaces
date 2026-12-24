(function () {
  var form = document.querySelector('.ask');
  if (!form) return;

  var status = form.querySelector('.ask-status');
  var button = form.querySelector('button');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    button.disabled = true;
    status.textContent = 'Sending...';

    fetch(form.action, {
      method: 'POST',
      headers: { 'Accept': 'application/json' },
      body: new FormData(form)
    })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        if (data.success) {
          form.reset();
          status.textContent = 'Thank you. Your question was sent.';
        } else {
          status.textContent = 'Something went wrong. Please email us instead.';
        }
      })
      .catch(function () {
        status.textContent = 'Something went wrong. Please email us instead.';
      })
      .then(function () {
        button.disabled = false;
      });
  });
})();
