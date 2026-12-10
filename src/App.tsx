import {Helmet} from 'react-helmet-async';
import {useTranslation} from 'react-i18next';
import {Navigate, Route, Routes} from 'react-router';
import {AppLayout} from './layouts/AppLayout';
import {AuthLayout} from './layouts/AuthLayout';
import {AuthPage} from './pages/auth/AuthPage';
import {TodoDetailPage} from './pages/todos/TodoDetailPage';
import {EditTodoPage, NewTodoPage} from './pages/todos/TodoFormPage';
import {TodoListPage} from './pages/todos/TodoListPage';
import {GuestOnly, RequireAuth} from './routing/guards';

function App() {
  const {i18n, t} = useTranslation();

  return (
    <>
      <Helmet
        titleTemplate={`%s - ${t('app.title')}`}
        defaultTitle={t('app.title')}
        htmlAttributes={{lang: i18n.resolvedLanguage}}
      >
        <meta name="description" content={t('app.description')} />
      </Helmet>

      <Routes>
        <Route element={<GuestOnly />}>
          <Route element={<AuthLayout />}>
            {/* The key resets the form when the user switches between the two pages. */}
            <Route path="/login" element={<AuthPage key="login" mode="login" />} />
            <Route path="/register" element={<AuthPage key="register" mode="register" />} />
          </Route>
        </Route>

        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route index element={<TodoListPage />} />
            <Route path="/todos/new" element={<NewTodoPage />} />
            <Route path="/todos/:key" element={<TodoDetailPage />} />
            <Route path="/todos/:key/edit" element={<EditTodoPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
