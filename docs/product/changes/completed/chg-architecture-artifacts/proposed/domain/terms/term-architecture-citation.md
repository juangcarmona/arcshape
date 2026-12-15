---
id: TERM-ARCHITECTURE-CITATION
type: domain-term
title: Architecture Citation
status: active
defined-in: BC-ARCHITECTURE-KNOWLEDGE
synonyms: []
uses-terms:
- TERM-ARCHITECTURE-ARTIFACT
---

## Definition

An explicit reference from a consumer document to an architecture artifact, carrying a stable target identity and a versioned content signature that identifies the content reviewed by the consumer.

## Distinguish From

A content signature detects changes; it is not an author signature, proof of approval, proof of semantic correctness, or a completeness claim. A navigational link alone does not pin reviewed content.

## Usage

A consumer can distinguish a current citation from changed content, a missing target, an unsupported signature version or an unavailable resolver. Product citations retain their ProductShape contract.
