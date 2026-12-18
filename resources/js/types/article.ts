// An article as /actions/haxor/articles/all returns it.
export interface Article {
    uuid: string;
    url: string;
    title: string;
    subject: string;
    language: string;
    image: string;
    teaser: string | null;
    intro: string;
}

// A source document behind an AI search answer; document_uid is an Article's uuid.
export interface AskSource {
    document_uid: string;
}

// The reply from /actions/ai-search/ask. Either field may be missing.
export interface AskResponse {
    answer?: string | null;
    sources?: AskSource[];
}
