#!/usr/bin/env python3
"""Checks official vestibular source PDFs and opens a review issue on changes."""
import hashlib
import json
import os
import subprocess
import sys
import urllib.parse
import urllib.request
from pathlib import Path

REPO = os.environ["GITHUB_REPOSITORY"]
TOKEN = os.environ["GITHUB_TOKEN"]
STATE_PATH = Path(".github/source-monitor-state.json")
SOURCES = [
    {"id": "enem-inep", "name": "INEP — Matriz de Referência do ENEM", "url": "https://download.inep.gov.br/enem/outros_documentos/enem_matriz_de_referencia_v1.pdf", "catalog": "supabase/functions/chat-ia/fontes-programas.ts"},
    {"id": "fuvest", "name": "FUVEST — Programa do Vestibular 2027", "url": "https://www.fuvest.br/wp-content/uploads/fuvest2027-programa-vestibular.pdf", "catalog": "supabase/functions/chat-ia/fontes-programas.ts"},
    {"id": "ita", "name": "ITA — Edital do Vestibular 2027", "url": "https://vestibular.ita.br/instrucoes/edital_2027.pdf", "catalog": "supabase/functions/chat-ia/fontes-programas.ts"},
    {"id": "puc-campinas", "name": "PUC-Campinas — Manual do Vestibular 2027", "url": "https://vestibular.puc-campinas.edu.br/wp-content/uploads/2026/08/manual-candidato-vestibular-1.pdf", "catalog": "supabase/functions/chat-ia/fontes-programas.ts"},
]

def api_request(url, payload=None):
    data = json.dumps(payload).encode() if payload is not None else None
    request = urllib.request.Request(
        url,
        data=data,
        headers={
            "Accept": "application/vnd.github+json",
            "Authorization": f"Bearer {TOKEN}",
            "X-GitHub-Api-Version": "2022-11-28",
            "Content-Type": "application/json",
        },
        method="POST" if payload is not None else "GET",
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.loads(response.read())

def fetch_digest(source):
    request = urllib.request.Request(source["url"], headers={"User-Agent": "VestibularPlusOfficialSourceMonitor/1.0"})
    with urllib.request.urlopen(request, timeout=90) as response:
        if response.status != 200:
            raise RuntimeError(f'{source["id"]}: HTTP {response.status}')
        digest = hashlib.sha256()
        total = 0
        while True:
            chunk = response.read(1024 * 1024)
            if not chunk:
                break
            total += len(chunk)
            if total > 40 * 1024 * 1024:
                raise RuntimeError(f'{source["id"]}: arquivo excede o limite de 40 MiB')
            digest.update(chunk)
        if total == 0:
            raise RuntimeError(f'{source["id"]}: arquivo vazio')
        return digest.hexdigest(), total

def open_review_issue(changes):
    fingerprint_data = "|".join(f"{source['id']}:{current}" for source, _, current, _ in changes)
    fingerprint = hashlib.sha256(fingerprint_data.encode()).hexdigest()[:12]
    title = f"Revisar mudança em fonte oficial [{fingerprint}]"
    sections = []
    for source, previous, current, size in changes:
        sections.append(
            f'### {source["name"]}\n'
            f'- Documento oficial: {source["url"]}\n'
            f'- Arquivo no catálogo: {source["catalog"]}\n'
            f'- SHA-256 anterior: {previous}\n'
            f'- SHA-256 atual: {current}\n'
            f'- Tamanho recebido: {size} bytes'
        )
    body = (
        "O monitor gratuito detectou alteração no conteúdo binário de uma fonte oficial.\n\n"
        "Revise o documento e confirme a edição/programa antes de atualizar o catálogo e os materiais usados pela IA. "
        "Este aviso não altera automaticamente o conteúdo pedagógico do site.\n\n"
        + "\n\n".join(sections)
        + "\n\nApós revisar, atualize verificadoEm, edicao e observações no catálogo, além dos materiais relacionados se aplicável."
    )
    issues_url = f"https://api.github.com/repos/{REPO}/issues?state=open&per_page=100"
    open_issues = api_request(issues_url)
    if any(issue.get("title") == title for issue in open_issues):
        print(f"Issue de revisão já aberta: {title}")
        return
    result = api_request(f"https://api.github.com/repos/{REPO}/issues", {"title": title, "body": body})
    print(f'Issue de revisão criada: {result.get("html_url", "(link indisponível)")}')

def save_state_and_push(state):
    STATE_PATH.write_text(json.dumps({"sources": state}, indent=2) + "\n", encoding="utf-8")
    subprocess.run(["git", "config", "user.name", "github-actions[bot]"], check=True)
    subprocess.run(["git", "config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com"], check=True)
    subprocess.run(["git", "add", str(STATE_PATH)], check=True)
    changed = subprocess.run(["git", "diff", "--cached", "--quiet"]).returncode != 0
    if not changed:
        print("Nenhuma mudança nas fontes oficiais.")
        return
    subprocess.run(["git", "commit", "-m", "chore: atualizar hashes das fontes oficiais"], check=True)
    subprocess.run(["git", "push", "origin", "HEAD:main"], check=True)

def main():
    state = json.loads(STATE_PATH.read_text(encoding="utf-8")).get("sources", {}) if STATE_PATH.exists() else {}
    next_state = {}
    changes = []
    for source in SOURCES:
        digest, size = fetch_digest(source)
        previous = state.get(source["id"])
        next_state[source["id"]] = digest
        print(f'{source["id"]}: verificado ({size} bytes)')
        if previous and previous != digest:
            changes.append((source, previous, digest, size))
    if changes:
        open_review_issue(changes)
    elif not state:
        print("Primeira execução: hashes de referência serão registrados sem abrir alerta.")
    save_state_and_push(next_state)

if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"Falha na verificação; nenhum hash novo será registrado: {error}", file=sys.stderr)
        raise
