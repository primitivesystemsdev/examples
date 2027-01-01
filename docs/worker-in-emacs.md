# Can four workers get every report out in 44 seconds?

Try two deadlines on the same six jobs. Emacs calls a local MCP server over standard input and output. You can read both answers without connecting a model or submitting a job.

## Run the example in Emacs

1. Start with Emacs 30.1 or newer and [mcp.el](https://github.com/lizqwerscott/mcp.el/tree/8ecabce10c587df514da08a5082e66d3dbcb2856) on your load path. This uses its synchronous client.
2. If you accept unsigned bundles, [verify and unpack Worker Planner 1.10.1](../examples/worker-planner/README.md#connect-worker-planner-1101). Use the two absolute paths in the printed JSON. You can stop there. Copilot setup is optional.
3. In a local Emacs Lisp buffer, replace the two paths below. Use the Node executable for `node` and the unpacked `server.mjs` for `server`. Review the code and run `M-x eval-buffer` in a buffer containing only this example.

```elisp
(require 'mcp)
(let* ((name "export-sizing")
       (node "/absolute/path/to/node")
       (server "/absolute/path/to/server.mjs")
       (current (gethash name mcp-server-connections))
       (default-directory (file-name-directory server)))
  (when (and current (jsonrpc-running-p current))
    (user-error "Another session is using %s" name))
  (unwind-protect
      (progn
        (mcp-connect-server name :command node :args (list server) :syncp t)
        (let ((connection (gethash name mcp-server-connections)))
          (with-output-to-temp-buffer "*Export deadlines*"
            (dolist (ms '(60000 44000))
              (let* ((args (list :source "example" :deadlineMs ms :maxWorkers 4))
                     (reply (mcp-call-tool connection "compare_worker_counts" args))
                     (part (elt (plist-get reply :content) 0)))
                (unless (and (not (eq t (plist-get reply :isError)))
                             (equal "text" (plist-get part :type))
                             (stringp (plist-get part :text)))
                  (error "Check the Worker Planner reply"))
                (princ (plist-get part :text))
                (princ "\n\n"))))))
    (mcp-stop-server name)))
```

Read the `*Export deadlines*` buffer. The client waits for each response and stops the server after the calls. Let Emacs finish closing the connection before you repeat the example. If it asks to kill a stderr buffer, cancel the prompt and wait for the pipe to close. [This can happen on an immediate restart](https://github.com/lizqwerscott/mcp.el/pull/94).

## What would you change?

At **60 seconds**, two workers leave one report waiting for 47 seconds. Its total time is 62 seconds. A third worker gets all six reports in on time.

At **44 seconds**, one report takes 45 seconds to run. Even a worker that starts it immediately misses the deadline. Look at the work in that report before adding capacity.

This replay assumes one queue, arrival order and equal worker speeds. It leaves out startup, retries and contention. [Try your own timings in a terminal](how-many-background-workers.md#use-your-own-timings) to see which problem you have.
