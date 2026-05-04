FROM apache/spark:3.5.3

USER root

# Create python symlink and install dependencies
RUN ln -sf /usr/bin/python3 /usr/bin/python && \
    pip3 install --upgrade pip

# Install Python dependencies
COPY requirements.txt /tmp/
RUN pip3 install --no-cache-dir -r /tmp/requirements.txt

# Download NLTK data
RUN python3 -c "import nltk; nltk.download('vader_lexicon', quiet=True); nltk.download('punkt', quiet=True); nltk.download('stopwords', quiet=True)"

# Create Ivy cache directory with proper permissions
RUN mkdir -p /opt/spark/.ivy2 && \
    chown -R spark:spark /opt/spark/.ivy2

# Pre-download Kafka packages as root
ENV SPARK_HOME=/opt/spark
RUN /opt/spark/bin/spark-submit \
    --packages org.apache.spark:spark-sql-kafka-0-10_2.12:3.5.0 \
    --conf spark.jars.ivy=/opt/spark/.ivy2 \
    --version || true

# Set proper ownership
RUN chown -R spark:spark /opt/spark/.ivy2

WORKDIR /app

# Switch back to spark user
USER spark
