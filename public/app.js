const h = React.createElement;
const { useState, useEffect } = React;

function App() {
  const [token, setToken] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');

  async function api(path, method = 'GET', body) {
    const response = await fetch('/api/' + path, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    if (!response.ok) throw new Error('Request failed: ' + response.status);
    if (response.headers.get('content-type')?.includes('json')) return response.json();
  }

  async function run(action) {
    try {
      setError('');
      await action();
    } catch (err) {
      setError(err.message);
    }
  }

  function loadTasks() {
    return run(async () => setTasks(await api('tasks')));
  }

  useEffect(() => {
    if (!token) return;
    loadTasks();
    const socket = io({ auth: { token } });
    // Refresh the board when another user changes a task.
    socket.on('changed', loadTasks);
    socket.on('connect', loadTasks);
    return () => socket.disconnect();
  }, [token]);

  function login(register = false) {
    return run(async () => {
      if (register) await api('register', 'POST', { email, password });
      const result = await api('login', 'POST', { email, password });
      setToken(result.token);
    });
  }

  function addTask(event) {
    event.preventDefault();
    return run(async () => {
      await api('tasks', 'POST', { title });
      setTitle('');
      await loadTasks();
    });
  }

  function updateTask(task) {
    return run(async () => {
      await api('tasks/' + task.id, 'PATCH', { done: !task.done });
      await loadTasks();
    });
  }

  function deleteTask(id) {
    return run(async () => {
      await api('tasks/' + id, 'DELETE');
      await loadTasks();
    });
  }

  const heading = h('h1', null, 'TeamBoard');
  const message = h('p', { role: 'alert' }, error);
  if (!token) {
    return h('div', null, heading, message,
      h('input', { type: 'email', placeholder: 'Email', 'aria-label': 'Email', value: email, onChange: e => setEmail(e.target.value) }),
      h('input', { type: 'password', placeholder: 'Password', 'aria-label': 'Password', value: password, onChange: e => setPassword(e.target.value) }),
      h('button', { onClick: () => login(true) }, 'Register'),
      h('button', { onClick: () => login() }, 'Login')
    );
  }

  const completed = tasks.filter(task => task.done).length;
  return h('div', null, heading, message,
    h('button', { onClick: () => { setToken(''); setTasks([]); } }, 'Log out'),
    h('div', { className: 'stats' }, `${tasks.length} total · ${completed} complete · ${tasks.length - completed} open`),
    h('form', { onSubmit: addTask },
      h('input', { required: true, maxLength: 200, value: title, 'aria-label': 'New task', placeholder: 'New task', onChange: e => setTitle(e.target.value) }),
      h('button', null, 'Add task')
    ),
    h('ul', null, tasks.map(task => h('li', { key: task.id },
      h('input', { type: 'checkbox', checked: task.done, 'aria-label': 'Complete ' + task.title, onChange: () => updateTask(task) }),
      h('span', null, task.title),
      h('button', { onClick: () => deleteTask(task.id) }, 'Delete')
    )))
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(h(App));
