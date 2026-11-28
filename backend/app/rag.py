try:
    import numpy as np
    from sentence_transformers import SentenceTransformer
    import faiss
except ImportError:
    np = None


class DocumentRAG:
    def __init__(self):
        self.model = None
        self.index = None
        self.chunks = []

    def build(self, chunks: list[dict]):
        if not chunks:
            raise ValueError("No document chunks available")
        if np is None:
            raise RuntimeError("RAG dependencies are missing. Install sentence-transformers and faiss-cpu.")
        self.chunks = chunks
        self.model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")
        embeddings = self.model.encode([c["text"] for c in chunks], normalize_embeddings=True)
        vectors = np.asarray(embeddings, dtype="float32")
        self.index = faiss.IndexFlatIP(vectors.shape[1])
        self.index.add(vectors)

    def retrieve(self, query: str, top_k: int = 5) -> list[dict]:
        if self.index is None or self.model is None:
            raise ValueError("RAG index has not been built")
        vector = np.asarray(self.model.encode([query], normalize_embeddings=True), dtype="float32")
        scores, indices = self.index.search(vector, min(top_k, len(self.chunks)))
        results = []
        for score, index in zip(scores[0], indices[0]):
            if index >= 0:
                item = dict(self.chunks[index])
                item["score"] = float(score)
                results.append(item)
        return results
