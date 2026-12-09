# Chapter 13: Machine learning and generative AI on Databricks (overview)

> **Level:** Level 2: Associate  
> **Time:** 3 h  
> **Before this:** ch06
>
> **You will be able to:**
> - Track experiments and register models with MLflow
> - Explain RAG and Vector Search
> - Know which ML/AI service fits which job

This chapter matters most if you aim for the ML or Generative AI exams, but a Data Engineer should recognize every term here.

## 13.1 The ML lifecycle on the platform

```
  PREPARE DATA --> BUILD FEATURES --> TRAIN + TRACK --> REGISTER MODEL --> SERVE --> MONITOR
   (Delta tables)   (feature tables)   (MLflow runs)     (Unity Catalog)   (batch or   (drift, quality)
                                                                            real-time)
```

## 13.2 MLflow: the four components

| Component | Job | Example |
| --- | --- | --- |
| Tracking | Records each training **run**: parameters, metrics, files (artifacts) | Compare accuracy across 20 runs |
| Models | A standard packaging format with "flavors" (sklearn, PyTorch, pyfunc...) | Load any logged model the same way |
| Model Registry | Versions and manages models, now through **Unity Catalog** | Promote version 3 to production |
| Projects | Reproducible packaged code | Rarely used in new work |

```
import mlflow
from sklearn.ensemble import RandomForestClassifier

mlflow.set_registry_uri('databricks-uc')               # register models in Unity Catalog

with mlflow.start_run():
    model = RandomForestClassifier(n_estimators=100).fit(X_train, y_train)
    mlflow.log_param('n_estimators', 100)
    mlflow.log_metric('accuracy', model.score(X_test, y_test))
    mlflow.sklearn.log_model(model, 'model',
                             registered_model_name='main.ml.churn_model')
```

**Model aliases** (like `champion` or `challenger`) point to a specific version, so serving code never needs a version number. They replaced the old fixed stages (Staging, Production) in Unity Catalog.

`mlflow.autolog()` logs parameters, metrics, and the model automatically for common libraries.

## 13.3 AutoML

AutoML tries several algorithms and settings for you on a dataset. It supports **classification, regression, and forecasting**. The important point: it is a *glass box*, meaning it produces readable notebooks of the best trial so you can inspect and customize it.

## 13.4 Feature engineering

A **feature** is an input column to a model (customer age, orders in the last 30 days). Databricks stores features as governed tables so training and serving use the **same logic**, which prevents *training-serving skew*. Time-aware lookups avoid *data leakage* (using information the model could not have known at that time).

## 13.5 Ways to train at scale

| Approach | What it is | Use when |
| --- | --- | --- |
| Single node (scikit-learn, XGBoost) | Train on one machine | Data fits in memory |
| Spark MLlib | Distributed algorithms and Pipelines | Data too big for one machine |
| Pandas UDF or `applyInPandas` | Train many small models, one per group | A model per store or per product |
| Pandas API on Spark | pandas-style code that runs distributed | Scale existing pandas code |
| Distributed deep learning (GPU clusters) | PyTorch or TensorFlow across GPUs | Large neural networks |

**Spark MLlib vocabulary:**

- **Transformer:** turns a DataFrame into another (has `transform()`). Example: a fitted model, or `VectorAssembler`.
- **Estimator:** learns from data (has `fit()`) and produces a Transformer. Example: `LogisticRegression`.
- **Pipeline:** a chain of stages treated as one estimator.
- **Evaluator:** computes a score (accuracy, RMSE).
- **CrossValidator and ParamGridBuilder:** tune hyperparameters.

## 13.6 Deploying models: all the options

| Mode | How it works | Use when |
| --- | --- | --- |
| Batch inference | Apply the model to a whole table on a schedule (for example with `mlflow.pyfunc.spark_udf`) | Nightly scores, no latency need |
| Real-time serving endpoint | A managed REST endpoint that scales automatically, serverless | Apps needing answers in milliseconds to seconds |
| Streaming inference | Apply the model inside a Structured Streaming query | Continuous event scoring |
| Foundation Model APIs | Ready-made hosted LLMs, pay per token or provisioned throughput | Quick start with LLMs |
| External models | A governed endpoint that proxies a third-party LLM provider | Use outside models with central access control |

## 13.7 Generative AI and RAG

**Retrieval-Augmented Generation (RAG)** lets an LLM answer from *your* documents instead of guessing.

```
  DOCUMENTS -> chunk -> embed (numbers) -> VECTOR SEARCH INDEX
                                                 |
  USER QUESTION -> embed -> find similar chunks -+-> prompt = question + chunks -> LLM -> answer
```

| Building block | Purpose |
| --- | --- |
| Embedding model | Converts text to vectors that capture meaning |
| Vector Search | Stores vectors and finds the most similar ones fast |
| Delta Sync Index | A vector index that **stays in sync** with a Delta table automatically (embeddings computed by Databricks or supplied by you) |
| Direct Vector Access Index | You insert and update vectors yourself through an API |
| AI Functions | SQL functions such as `ai_query` that call models directly from SQL |
| Agent Framework and evaluation | Build, test, and score LLM agents and RAG apps |
| Guardrails and monitoring | Filter unsafe content, log requests and responses |

**Example in SQL:**

```
SELECT review_id,
       ai_query('databricks-meta-llama-3-3-70b-instruct',
                CONCAT('Classify the sentiment as positive, neutral, or negative: ', review_text)) AS sentiment
FROM reviews;
```

Model endpoint names change over time, so check the current list of available endpoints in your workspace.

## 13.8 Monitoring models

- **Data drift:** incoming data changes from what the model trained on.
- **Concept drift:** the relationship between inputs and the right answer changes.
- **Inference tables** log every request and response from an endpoint, and **Lakehouse Monitoring** tracks quality and drift over time.

## 13.9 Level up: examples, comparisons, and traps

**Worked example: batch scoring with a registered model.**

```
import mlflow
mlflow.set_registry_uri('databricks-uc')

# A Spark UDF loads the model version that currently holds the 'champion' alias
predict = mlflow.pyfunc.spark_udf(spark, 'models:/main.ml.churn_model@champion')

customers = spark.table('main.gold.customer_features')
scored = customers.withColumn('churn_score', predict(*[c for c in customers.columns if c != 'customer_id']))

scored.select('customer_id', 'churn_score').write.mode('overwrite').saveAsTable('main.gold.churn_scores')
```

Promoting a new model means moving the `champion` alias to a new version. The scoring code does not change.

**Worked example: the life of a model in Unity Catalog.**

```
1. Train in a notebook, log with MLflow          -> run with params, metrics, artifacts
2. Register as main.ml.churn_model               -> version 1, 2, 3 ...
3. Set alias 'challenger' on the newest version  -> evaluate against 'champion'
4. Move alias 'champion' to the winner           -> batch jobs and endpoints pick it up
5. Monitor predictions and drift                 -> retrain when quality drops
```

**Comparison: three ways to make an LLM useful on your data.**

| | Prompt engineering | RAG (retrieval-augmented generation) | Fine-tuning |
| --- | --- | --- | --- |
| What changes | Only the instructions | The model gets relevant documents at question time | The model's weights |
| Uses fresh company data | No | Yes, as soon as the index updates | Only what was in the training data |
| Cost and effort | Lowest | Medium (chunking, embeddings, Vector Search) | Highest (data prep, training, evaluation) |
| Cites sources | No | Yes | No |
| Use when | Format or tone changes | Answers must come from your documents | You need a new style or skill the model lacks |

**Comparison: deployment options.**

| | Batch inference | Real-time serving endpoint |
| --- | --- | --- |
| Latency | Minutes to hours | Milliseconds |
| Cost | Pay only during the job | Endpoint running (or scale to zero) |
| Example | Nightly churn scores for all customers | Fraud check during checkout |

**Common traps:**

- Training on data that includes the answer (data leakage), such as a "cancelled_at" column in a churn model, gives great test scores and useless predictions.
- Older material uses model **stages** (Staging, Production). Unity Catalog uses **aliases** (`@champion`).
- RAG quality depends mostly on retrieval: bad chunks or a stale index give bad answers no matter how good the LLM is.
- `mlflow.autolog()` logs a lot, but you still need to log the data version and custom metrics you care about.

**Drill questions:**

1. *What URI loads the version with the `champion` alias of `main.ml.churn_model`?* `models:/main.ml.churn_model@champion`.
2. *A chatbot must answer from HR policies updated weekly and cite them. RAG or fine-tuning?* RAG.
3. *Nightly scores for 10 million customers. Batch or real-time?* Batch inference.
4. *What replaced model stages in Unity Catalog?* Aliases.

## Takeaway notes: Chapter 13

- MLflow: Tracking (runs), Models (packaging), Registry (versions, aliases), Projects.
- Register models in Unity Catalog and use aliases like `champion`.
- AutoML = classification, regression, forecasting, with editable notebooks.
- Estimator `fit()` makes a Transformer. Transformer `transform()` adds columns.
- Serving: batch, real-time endpoint, streaming. Foundation Model APIs for hosted LLMs.
- RAG = retrieve relevant chunks with Vector Search, then prompt the LLM. Delta Sync Index stays up to date automatically.
- Watch for data drift and concept drift.

## Self-test: Chapter 13

1. *Which MLflow part records parameters and metrics for each training run?* Tracking.
2. *What does an alias like `champion` do?* Points to one model version so consumers need no version number.
3. *Which index type keeps itself updated from a Delta table?* Delta Sync Index.
4. *Estimator or Transformer: which has `fit()`?* Estimator.

---

← Previous: [Chapter 12: Databricks SQL, dashboards, performance, and cost](ch12-sql-dashboards-performance-cost.md)  
[Level index](README.md) · [Course map](../README.md) · [Progress](../PROGRESS.md)  
Next: [Chapter 16: Spark performance engineering](../level-3-practitioner/ch16-spark-performance.md) →
