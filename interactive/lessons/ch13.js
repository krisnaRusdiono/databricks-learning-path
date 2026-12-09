// Lesson for level-2-associate/ch13-ml-and-genai-overview.md.
// Lightly tested on the Data Engineer exams; core for the ML and GenAI exams.
LESSONS.push({
  id: 'ch13',
  title: 'Ch 13: ML and GenAI overview',
  intro: 'Recognise every ML and AI term a data engineer meets: the ML lifecycle, MLflow, AutoML, features, training at scale, deployment options, RAG and Vector Search, AI Functions and monitoring.',
  missions: [
    {type: 'order', title: 'The ML lifecycle', hint: 'Put the stages in order.',
     steps: ['Prepare data (Delta tables)', 'Build features (feature tables)', 'Train and track (MLflow runs)', 'Register the model (Unity Catalog)', 'Serve (batch or real time)', 'Monitor (drift, quality)'],
     doneMsg: 'And then retrain when quality drops.',
     explain: `<p>Data engineers own the first two stages and feed the rest: features stored as governed tables give training and serving the same logic, which prevents <b>training-serving skew</b>; time-aware lookups prevent <b>data leakage</b>.</p>`},

    {type: 'mcq', title: 'MLflow', hint: 'Four components and the Unity Catalog way.',
     items: [
      {q: 'Which component records parameters, metrics and artifacts for each training run?', o: ['Tracking', 'Models', 'Registry', 'Projects'], a: 0, why: 'Compare accuracy across 20 runs.'},
      {q: 'Load any logged model the same way, whatever library trained it.', o: ['Tracking', 'Models (flavors such as sklearn, pytorch, pyfunc)', 'Projects', 'AutoML'], a: 1, why: 'A standard packaging format.'},
      {q: 'What replaced the old Staging and Production stages in Unity Catalog?', o: ['Tags', 'Aliases such as @champion and @challenger', 'Branches', 'Folders'], a: 1, why: 'Serving code never needs a version number.'},
      {q: 'URI for the champion version of main.ml.churn_model?', o: ['models:/main.ml.churn_model@champion', 'models:/churn_model/Production', 'uc:/churn/champion', 'main.ml.churn_model.champion'], a: 0, why: 'Promoting = moving the alias.'},
      {q: 'Log parameters, metrics and the model automatically for common libraries.', o: ['mlflow.autolog()', 'mlflow.start_run() only', 'AutoML', 'spark_udf'], a: 0, why: 'Still log the data version and custom metrics yourself.'},
      {q: 'AutoML is a "glass box" because…', o: ['It is free', 'It generates readable notebooks of the best trial you can inspect and edit', 'It hides its code', 'It only does forecasting'], a: 1, why: 'Supports classification, regression and forecasting.'}],
     explain: `<pre><code>import mlflow
mlflow.set_registry_uri("databricks-uc")
with mlflow.start_run():
    model = RandomForestClassifier(n_estimators=100).fit(X_train, y_train)
    mlflow.log_param("n_estimators", 100)
    mlflow.log_metric("accuracy", model.score(X_test, y_test))
    mlflow.sklearn.log_model(model, "model", registered_model_name="main.ml.churn_model")</code></pre>`},

    {type: 'mcq', title: 'Training and serving', hint: 'Pick the approach.',
     items: [
      {q: 'One small forecasting model per store, for 2,000 stores.', o: ['Single node only', 'Pandas UDF / applyInPandas: one model per group', 'One giant MLlib model', 'Fine-tuning'], a: 1, why: 'Many small models in parallel.'},
      {q: 'In Spark MLlib, which has fit() and produces a Transformer?', o: ['Estimator', 'Transformer', 'Evaluator', 'Pipeline stage only'], a: 0, why: 'A fitted model is a Transformer with transform(). VectorAssembler is a Transformer.'},
      {q: 'Nightly churn scores for 10 million customers.', o: ['Real-time endpoint', 'Batch inference (e.g. mlflow.pyfunc.spark_udf)', 'Streaming only', 'Genie'], a: 1, why: 'No latency need; pay only during the job.'},
      {q: 'A fraud check during checkout, answering in milliseconds.', o: ['Batch inference', 'A real-time model serving endpoint', 'AutoML', 'A dashboard'], a: 1, why: 'Managed, serverless, auto-scaling REST endpoint.'},
      {q: 'Use a third-party LLM provider with central governance and access control.', o: ['External models endpoint', 'A secret in a notebook', 'AutoML', 'Delta Sharing'], a: 0, why: 'Foundation Model APIs give ready-made hosted LLMs, per token or provisioned throughput.'}],
     explain: `<p>Training: single node (fits in memory), Spark MLlib (distributed; estimators, transformers, pipelines, evaluators, CrossValidator), Pandas UDFs (many small models), pandas API on Spark, distributed deep learning. Serving: batch, real-time endpoint, streaming, Foundation Model APIs, external models.</p>`},

    {type: 'mcq', title: 'RAG and AI Functions', hint: 'Making LLMs answer from your data.',
     items: [
      {q: 'A chatbot must answer from HR policies updated weekly and cite them.', o: ['Fine-tuning', 'RAG', 'Prompt engineering only', 'AutoML'], a: 1, why: 'Fresh data at question time, with sources.'},
      {q: 'A vector index that stays in sync with a Delta table automatically.', o: ['Delta Sync Index', 'Direct Vector Access Index', 'A materialized view', 'A temp view'], a: 0, why: 'With Direct Vector Access you insert and update vectors yourself.'},
      {q: 'Classify review sentiment straight from SQL.', o: ['ai_query(...) and other AI Functions', 'A Python UDF only', 'COPY INTO', 'Genie'], a: 0, why: 'Check which model endpoints your workspace offers.'},
      {q: 'RAG answers are poor even with a strong LLM. Most likely culprit?', o: ['The LLM', 'Retrieval: bad chunks or a stale index', 'The dashboard', 'Photon'], a: 1, why: 'Retrieval quality dominates.'},
      {q: 'Change only the model\'s tone or output format, cheaply.', o: ['Prompt engineering', 'Fine-tuning', 'RAG', 'Vector Search'], a: 0, why: 'Fine-tuning changes weights: highest cost, for new styles or skills.'}],
     explain: `<pre><code>DOCUMENTS -> chunk -> embed -> VECTOR SEARCH INDEX
QUESTION  -> embed -> find similar chunks -> prompt = question + chunks -> LLM -> answer</code></pre>
      <p>Building blocks: embedding model, Vector Search (Delta Sync or Direct Vector Access index), AI Functions (ai_query), Agent Framework and evaluation, guardrails and monitoring.</p>`},

    {type: 'tf', title: 'Monitoring and traps', hint: 'Quick fire.',
     items: [
      {q: 'Data drift means incoming data changes from what the model trained on.', a: true, why: 'Concept drift: the relationship between inputs and the right answer changes.'},
      {q: 'A churn model trained with a "cancelled_at" column will predict well in production.', a: false, why: 'Data leakage: it contains the answer.'},
      {q: 'Inference tables log every request and response of a serving endpoint.', a: true, why: 'Lakehouse Monitoring tracks quality and drift over time.'},
      {q: 'Unity Catalog models still use Staging and Production stages.', a: false, why: 'Aliases replaced them.'}],
     explain: `<p>Monitor data drift and concept drift with inference tables and Lakehouse Monitoring. Avoid leakage. Use aliases, not stages.</p>`},

    {type: 'check', title: 'Do it for real', hint: 'Optional for the Data Engineer track. Some AI features may be limited in Free Edition.',
     tasks: [
      {title: 'Track a tiny experiment', how: '<pre><code>import mlflow\nmlflow.autolog()\nfrom sklearn.datasets import load_iris\nfrom sklearn.linear_model import LogisticRegression\nX, y = load_iris(return_X_y=True)\nwith mlflow.start_run():\n    LogisticRegression(max_iter=200).fit(X, y)</code></pre>Open the run under Experiments and find its parameters and metrics.'},
      {title: 'Try an AI Function', how: '<pre><code>%sql\nSELECT ai_query(\'databricks-meta-llama-3-3-70b-instruct\', \'Classify the sentiment: the coffee was cold\')</code></pre>If the endpoint name is not available, pick one listed under Serving.'},
      {title: 'Explain RAG out loud', how: 'Draw the RAG diagram from memory and explain each box in two minutes.'}],
     explain: `<p>You logged an MLflow run and (if available) called an LLM from SQL.</p>`}
  ],
  summary: `
    <h3>Lifecycle and MLflow</h3>
    <p>Prepare → features → train and track → register → serve → monitor. MLflow: Tracking, Models (flavors), Registry in Unity Catalog with aliases (@champion), Projects; autolog. AutoML: classification, regression, forecasting, glass-box notebooks.</p>
    <h3>Features and training</h3>
    <p>Feature tables prevent training-serving skew; time-aware lookups prevent leakage. Single node, MLlib (estimator fit → transformer transform, pipelines, evaluators, CrossValidator), Pandas UDFs for many small models, pandas API on Spark, distributed DL.</p>
    <h3>Serving and GenAI</h3>
    <p>Batch (spark_udf), real-time endpoints, streaming, Foundation Model APIs, external models. RAG: chunk, embed, Vector Search (Delta Sync or Direct Vector Access), prompt. AI Functions (ai_query). Prompt engineering vs RAG vs fine-tuning.</p>
    <h3>Monitoring</h3>
    <p>Data drift, concept drift, inference tables, Lakehouse Monitoring.</p>`
});
