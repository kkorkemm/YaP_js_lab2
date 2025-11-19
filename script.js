class PasswordManager {
    constructor() {
        this.passwords = this.loadPasswords();
        this.init();
    }

    init() {
        this.renderPasswordTable();
        this.setupEventListeners();
    }

    registerServiceWorker() {
    if ('serviceWorker' in navigator) {
        // Сначала удалим старый Service Worker если есть
        navigator.serviceWorker.getRegistrations().then(registrations => {
            for (let registration of registrations) {
                registration.unregister();
                console.log('Старый SW удален');
            }
            
            // Регистрируем новый
            return navigator.serviceWorker.register('./service-worker.js', {
                scope: './'
            });
        })
        .then(registration => {
            console.log('Service Worker зарегистрирован');
            
            // Принудительно обновляем страницу после регистрации
            if (!navigator.serviceWorker.controller) {
                console.log('Перезагрузка для активации SW...');
                window.location.reload();
            }
        })
        .catch(error => {
            console.log('Ошибка регистрации SW:', error);
        });
    }
}
    loadPasswords() {
        const stored = localStorage.getItem('passwords');
        return stored ? JSON.parse(stored) : [];
    }

    savePasswords() {
        localStorage.setItem('passwords', JSON.stringify(this.passwords));
    }

    addPassword(url, login, password) {
        const newPassword = {
            id: Date.now().toString(),
            url,
            login,
            password
        };

        this.passwords.push(newPassword);
        this.savePasswords();
        this.renderPasswordTable();
        this.showNotification('Пароль успешно сохранен');
    }

    deletePassword(id) {
        if (confirm('Вы уверены, что хотите удалить этот пароль?')) {
            this.passwords = this.passwords.filter(p => p.id !== id);
            this.savePasswords();
            this.renderPasswordTable();
            this.showNotification('Пароль успешно удален');
        }
    }

    generatePassword(length, options) {
        const uppercase = 'QWERTYUIOPASDFGHJKLZXCVBNM';
        const lowercase = 'qwertyuiopasdfghjklzxcvbnm';
        const numbers = '0123456789';
        const symbols = '!@#$%^&*_?';

        let alphabet = '';
        if (options.uppercase) alphabet += uppercase;
        if (options.lowercase) alphabet += lowercase;
        if (options.numbers) alphabet += numbers;
        if (options.symbols) alphabet += symbols;
        
        if (alphabet === '') {
            alphabet = uppercase + lowercase + numbers + symbols;
        }

        let random_pwd = '';
        for (let i = 0; i < length; i++) {
            const random_index = Math.floor(Math.random() * alphabet.length);
            random_pwd += alphabet[random_index];
        }

        return random_pwd;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    renderPasswordTable() {
        const tableBody = document.getElementById('password-table__body');
        const emptyState = document.getElementById('empty-table');
        
        if (this.passwords.length === 0) {
            tableBody.innerHTML = '';
            emptyState.style.display = 'block';
            return;
        }
        else  {
            emptyState.style.display = 'none';
        }
        
        emptyState.style.display = 'none';
        
        tableBody.innerHTML = this.passwords.map(password => `
            <tr>
                <td>
                    <div>
                        <span>${this.escapeHtml(password.url)}</span>
                    </div>
                </td>
                <td>${this.escapeHtml(password.login)}</td>
                <td>
                    <div class="password-cell">
                        <span id="password-${password.id}">${'*'.repeat(password.password.length)}</span>
                    </div>
                </td>
                <td>
                    <div class="actions-cell">
                        <button class="btn-icon btn-view" onclick="passwordManager.togglePasswordVisibility('${password.id}')" title="Показать/скрыть">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn-icon btn-copy" onclick="passwordManager.copyToClipboard('${password.id}')" title="Копировать пароль">
                            <i class="fas fa-copy"></i>
                        </button>
                        <button class="btn-icon btn-delete" onclick="passwordManager.deletePassword('${password.id}')" title="Удалить">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    // Переключение видимости пароля
    togglePasswordVisibility(id) {
        const password = this.passwords.find(p => p.id === id);
        if (!password) return;
        
        const passwordElement = document.getElementById(`password-${id}`);
        const buttonElement = document.querySelector(`button[onclick="passwordManager.togglePasswordVisibility('${id}')"] i`);
        
        if (passwordElement.textContent.includes('*')) {
            passwordElement.textContent = password.password;
            buttonElement.className = 'fas fa-eye-slash';
        } else {
            passwordElement.textContent = '*'.repeat(password.password.length);
            buttonElement.className = 'fas fa-eye';
        }
    }

    // Копирование в буфер обмена
    copyToClipboard(id, type = 'password') {
        const password = this.passwords.find(p => p.id === id);
        if (!password) return;
        
        const textToCopy = type === 'password' ? password.password : password.login;
        
        navigator.clipboard.writeText(textToCopy)
            .then(() => {
                this.showNotification(`${type === 'password' ? 'Пароль' : 'Логин'} скопирован в буфер обмена`);
            })
            .catch(err => {
                console.error('Ошибка копирования: ', err);
                this.showNotification('Ошибка копирования', 'error');
            });
    }

    showNotification(message, type = 'success') {
        // Удаляем существующие уведомления
        const existingNotification = document.querySelector('.notification');
        if (existingNotification) {
            existingNotification.remove();
        }
        
        const notification = document.createElement('div');
        notification.className = `notification ${type === 'error' ? 'error' : ''}`;
        notification.innerHTML = `
            <span>${message}</span>
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => notification.classList.add('show'), 100);
        
        // Автоматически скрыть через 3 секунды
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    // Настройка обработчиков событий
    setupEventListeners() {
        const form = document.getElementById('passwordForm');
        const generateBtn = document.getElementById('generateBtn');
        const usePasswordBtn = document.getElementById('usePasswordBtn');
        const lengthSlider = document.getElementById('password-length');
        
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const url = document.getElementById('url').value.trim();
            const login = document.getElementById('login').value.trim();
            const password = document.getElementById('password').value.trim();
            
            if (!url || !login || !password) {
                this.showNotification('Заполните все поля', 'error');
                return;
            }
            
            this.addPassword(url, login, password);
            
            // Очистка формы
            form.reset();
            document.getElementById('password').value = '';
            lengthSlider.value = '12';
        });
        
        generateBtn.addEventListener('click', () => {
            const length = parseInt(document.getElementById('password-length').value);
            const options = {
                uppercase: document.getElementById('pwd-uppercase').checked,
                lowercase: document.getElementById('pwd-lowercase').checked,
                numbers: document.getElementById('pwd-numbers').checked,
                symbols: document.getElementById('pwd-symbols').checked
            };
            
            const generatedPassword = this.generatePassword(length, options);
            document.getElementById('generatedPassword').value = generatedPassword;
        });
        
        usePasswordBtn.addEventListener('click', () => {
            const generatedPassword = document.getElementById('generatedPassword').value;
            if (generatedPassword) {
                document.getElementById('password').value = generatedPassword;
                this.showNotification('Сгенерированный пароль добавлен в форму');
            }
        });
    }
}
        

// Инициализация приложения после загрузки DOM
document.addEventListener('DOMContentLoaded', () => {
    window.passwordManager = new PasswordManager();
    
    // Регистрация Service Worker для PWA
    if ('serviceWorker' in navigator && 
    (location.protocol === 'https:' || location.hostname === 'localhost')) {
    // Регистрируем только на HTTPS или localhost
        navigator.serviceWorker.register('service-worker.js')
            .then(registration => {
                console.log('Service Worker зарегистрирован:', registration);
            })
            .catch(error => {
                console.log('Ошибка регистрации Service Worker:', error);
            });
    }
});

