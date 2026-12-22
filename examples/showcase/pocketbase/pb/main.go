package main

import (
	"bytes"
	"log"
	"net/http"

	_ "github.com/ncruces/go-sqlite3/driver"
	"github.com/pocketbase/dbx"
	"github.com/pocketbase/pocketbase"
	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/plugins/jsvm"
	"github.com/pocketbase/pocketbase/plugins/migratecmd"
)

const pragmas = "?_pragma=busy_timeout(10000)" +
	"&_pragma=journal_mode(WAL)" +
	"&_pragma=journal_size_limit(200000000)" +
	"&_pragma=synchronous(NORMAL)" +
	"&_pragma=foreign_keys(ON)" +
	"&_pragma=temp_store(MEMORY)" +
	"&_pragma=cache_size(-32000)"

const dashScript = `<script>
(() => {
  addEventListener("keydown", (e) => {
    if (e.altKey && e.code === "Digit1") {
      e.preventDefault();
      parent.postMessage("bp:toggle-terminals", "*");
    }
  }, true);

  let login = null;

  function fill() {
    if (!login) return;
    const pass = document.querySelector("form input[type=password]");
    if (!pass || pass.dataset.bpFilled) return;
    const id = pass.form.querySelector(
      "input:not([type=password]):not([type=hidden]):not([type=checkbox])"
    );
    if (!id) return;
    for (const [el, value] of [[id, login.email], [pass, login.password]]) {
      if (el.value) continue;
      el.value = value;
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }
    pass.dataset.bpFilled = "1";
  }

  addEventListener("message", (e) => {
    if (e.source !== parent || !e.data || e.data.type !== "bp:login") return;
    login = e.data;
    fill();
  });

  new MutationObserver(fill).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
})();
</script>`

func main() {
	app := pocketbase.NewWithConfig(pocketbase.Config{
		DBConnect: func(dbPath string) (*dbx.DB, error) {
			return dbx.Open("sqlite3", "file:"+dbPath+pragmas)
		},
	})

	jsvm.MustRegister(app, jsvm.Config{})
	migratecmd.MustRegister(app, app.RootCmd, migratecmd.Config{
		TemplateLang: migratecmd.TemplateLangJS,
	})

	app.OnServe().BindFunc(func(se *core.ServeEvent) error {
		se.Router.BindFunc(allowFraming)
		se.Router.BindFunc(injectToggle)
		return se.Next()
	})

	if err := app.Start(); err != nil {
		log.Fatal(err)
	}
}

// Lets the page embed the UI
func allowFraming(e *core.RequestEvent) error {
	h := e.Response.Header()
	h.Del("X-Frame-Options")
	h.Set("Content-Security-Policy", "frame-ancestors *")
	return e.Next()
}

// Adds dashScript to the UI
func injectToggle(e *core.RequestEvent) error {
	if e.Request.Method != http.MethodGet || e.Request.URL.Path != "/_/" {
		return e.Next()
	}

	for _, k := range []string{"Accept-Encoding", "If-None-Match", "If-Modified-Since", "Range"} {
		e.Request.Header.Del(k)
	}

	orig := e.Response
	cw := &captureWriter{ResponseWriter: orig, status: http.StatusOK}
	e.Response = cw
	err := e.Next()
	e.Response = orig
	if err != nil {
		return err
	}

	body := bytes.Replace(cw.buf.Bytes(), []byte("</head>"), []byte(dashScript+"</head>"), 1)
	orig.Header().Del("Content-Length")
	orig.WriteHeader(cw.status)
	_, err = orig.Write(body)
	return err
}

type captureWriter struct {
	http.ResponseWriter
	buf    bytes.Buffer
	status int
}

func (w *captureWriter) WriteHeader(code int) { w.status = code }

func (w *captureWriter) Write(b []byte) (int, error) { return w.buf.Write(b) }

func (w *captureWriter) Unwrap() http.ResponseWriter { return w.ResponseWriter }
