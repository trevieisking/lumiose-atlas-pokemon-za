const maximumPhotoBytes = 1024 * 1024;
export const photoEndpoint = 'https://xzxqfrvqdgkzwujbkdbk.supabase.co/functions/v1/lumiose-atlas-feedback';

export function addReportPhoto(form) {
  const field = document.createElement('fieldset');
  field.className = 'report-photo';
  field.innerHTML = `
    <legend>Add a photo (optional)</legend>
    <small>A screenshot or photo can help us find the problem. It goes privately with your report.</small>
    <div class="report-photo-actions">
      <button type="button" data-choose>Choose photo</button>
      <button type="button" class="report-photo-camera" data-camera>Take photo</button>
      <button type="button" data-remove hidden>Remove photo</button>
    </div>
    <input type="file" accept="image/*" data-photo-file hidden>
    <input type="file" accept="image/*" capture="environment" data-photo-capture hidden>
    <small role="status" data-selection hidden></small>`;
  form.querySelector('button[type="submit"]').before(field);
  const fileInput = field.querySelector('[data-photo-file]');
  const cameraInput = field.querySelector('[data-photo-capture]');
  const choose = field.querySelector('[data-choose]');
  const camera = field.querySelector('[data-camera]');
  const remove = field.querySelector('[data-remove]');
  const selection = field.querySelector('[data-selection]');
  let selected;
  let invalid = false;
  let submissionId;
  let preparedPhoto;

  function clear() {
    fileInput.value = '';
    cameraInput.value = '';
    selected = undefined;
    invalid = false;
    submissionId = undefined;
    preparedPhoto = undefined;
    selection.textContent = '';
    selection.hidden = true;
    remove.hidden = true;
  }

  function select(event) {
    const file = event.target.files[0];
    if (!file) return;
    clear();
    selection.hidden = false;
    remove.hidden = false;
    if (!file.size || file.size > 20 * 1024 * 1024 ||
        (file.type && !file.type.startsWith('image/'))) {
      invalid = true;
      selection.textContent = 'Choose a photo under 20 MB or remove it to send your report.';
      return;
    }
    selected = file;
    submissionId = crypto.randomUUID();
    selection.textContent = 'Selected: ' + file.name;
  }

  choose.addEventListener('click', () => fileInput.click());
  camera.addEventListener('click', () => cameraInput.click());
  remove.addEventListener('click', () => { clear(); choose.focus(); });
  fileInput.addEventListener('change', select);
  cameraInput.addEventListener('change', select);

  return {
    field,
    clear,
    async request(payload) {
      if (invalid) throw new Error('Choose a valid photo or remove it to send your report.');
      if (!selected) return null;
      preparedPhoto ??= await compressPhoto(selected);
      const body = new FormData();
      for (const [name, value] of Object.entries(payload)) body.set(name, value);
      body.set('photoId', submissionId);
      body.set('photo', preparedPhoto, 'report.jpg');
      return body;
    }
  };
}

async function compressPhoto(file) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('This photo could not be opened. Choose a JPEG, PNG or screenshot, or remove the photo.');
  }
  try {
    const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d', {alpha: false});
    if (!context) throw new Error('This browser could not prepare the photo.');
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.84, 0.65]) {
      const photo = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (photo?.type === 'image/jpeg' && photo.size <= maximumPhotoBytes) return photo;
    }
    throw new Error('This photo is too large. Choose a smaller photo or remove it to send your report.');
  } finally {
    bitmap.close();
  }
}
