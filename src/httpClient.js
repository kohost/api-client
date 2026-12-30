/**
 * @typedef {Object} RequestConfig
 * @property {string} url
 * @property {string} [method]
 * @property {unknown} [data]
 * @property {object | null} [params]
 * @property {Record<string, string> | null} [headers]
 */

/** @param {Response} response */
function readJsonBody(response) {
  return response.json().catch((error) => {
    if (response.ok) throw error;
  });
}

/**
 * statusText is always empty over HTTP/2, so the message falls back to the
 * status.
 * @param {Response} response
 */
function createStatusError(response) {
  const error = new Error(
    response.statusText || `Request failed with status ${response.status}`,
  );
  error.status = response.status;
  error.statusCode = response.status;
  return error;
}

export class KohostHTTPClient {
  #onSuccess;
  #onError;

  /**
   * @param {Object} options - The options to create the client
   * @param {string | URL} options.url - The base URL for the API endpoint
   * @param {string | null} [options.organizationId] - The organization ID
   * @param {string | null} [options.propertyId] - The property ID
   * @param {string} [options.apiKey] - The API key to use for requests
   * @param {Headers | Record<string, string>} [options.headers] - Additional headers to send with each request
   * @param {(response: any) => any} [options.onSuccess] - A callback to handle successful responses
   * @param {(error: any) => any} [options.onError] - A callback to handle errors
   */
  constructor(
    options = {
      url: "",
      propertyId: "",
      organizationId: "",
      apiKey: "",
      headers: new Headers({}),
      onSuccess: (response) => response,
      onError: (error) => error,
    },
  ) {
    if (!options.url) throw new Error("options.url is required");
    this.options = options;

    this.baseUrl = new URL(options.url);
    this.headers = new Headers({
      "Content-Type": "application/json",
      Accept: "application/json",
      ...options.headers,
    });

    if (options.apiKey) {
      this.headers.set(KohostHTTPClient.defs.apiKeyHeader, options.apiKey);
    }

    if (options.propertyId) {
      this.propertyId = options.propertyId;
    }

    if (options.organizationId) {
      this.organizationId = options.organizationId;
    }

    this.#onSuccess = options.onSuccess
      ? options.onSuccess
      : (response) => response;

    this.#onError = options.onError ? options.onError : (error) => error;

    this.callbacks = {};
  }

  /**
   *
   * @param {"LoginRequired"} event
   * @param {Function} callback
   */
  on(event, callback) {
    if (typeof callback !== "function") {
      throw new Error("Callback must be a function");
    }
    if (!this.callbacks[event]) {
      this.callbacks[event] = [];
    }
    this.callbacks[event].push(callback);
  }

  emit(event, ...args) {
    if (this.callbacks[event]) {
      this.callbacks[event].forEach((callback) => callback(...args));
    }
  }

  /**
   * @param {string} orgId
   * @returns {void}
   * @memberof KohostApiClient
   * @example
   * client.organizationId = "1234";
   */
  set organizationId(orgId) {
    const key = KohostHTTPClient.defs.organizationHeader;
    this.headers.set(key, orgId);
  }

  get organizationId() {
    const key = KohostHTTPClient.defs.organizationHeader;
    return this.headers.get(key);
  }

  /**
   * @param {string} propertyId
   * @returns {void}
   * @memberof KohostApiClient
   * @example
   * client.propertyId = "1234";
   */

  set propertyId(propertyId) {
    const key = KohostHTTPClient.defs.propertyHeader;
    this.headers.set(key, propertyId);
  }

  get propertyId() {
    const key = KohostHTTPClient.defs.propertyHeader;
    return this.headers.get(key);
  }

  static get defs() {
    return {
      apiKeyHeader: "X-Api-Key",
      propertyHeader: "X-Property-Id",
      organizationHeader: "X-Organization-Id",
    };
  }

  /**
   * Resolves to the whole reply. A list also carries the `query` it answers.
   *
   * @template {{ config: RequestConfig }} Command
   * @param {Command} command
   * @returns {Promise<{ data: import('./lib/useCaseDefinition.js').CommandReplyData<Command>, query?: unknown }>}
   */
  async send(command) {
    const commandConfig = command.config;
    const request = this.createRequest(commandConfig);

    const response = await fetch(request);

    const isJsonResponse =
      response.headers.get("Content-Type")?.includes("application/json") ||
      false;

    const responseData = isJsonResponse
      ? await readJsonBody(response)
      : response.body;

    if (!response.ok) {
      const status = response.status;

      let error = responseData?.error || createStatusError(response);
      const errorMessage = responseData?.error?.message;

      const expectedError = status >= 400 && status < 500;

      if (expectedError && errorMessage === "Login Required") {
        this.#onLoginRequired();
        return Promise.reject(error);
      }

      if (
        expectedError &&
        errorMessage === "No auth header or cookie provided"
      ) {
        this.#onLoginRequired();
        return Promise.reject(error);
      }

      error = this.#onError(error);

      return Promise.reject(error);
    }

    return this.#onSuccess(responseData);
  }

  #onLoginRequired() {
    this.emit("LoginRequired");
  }

  /**
   * @param {RequestConfig} config
   * @returns {Request}
   */
  createRequest(config) {
    if (typeof config.headers !== "object") {
      config.headers = {};
    }

    let apiPath = config.url;

    if (apiPath.startsWith("/")) {
      apiPath = `.${apiPath}`;
    }
    const url = new URL(apiPath, this.baseUrl);
    const method = config.method?.toUpperCase() || "GET";

    if (config.params && typeof config.params === "object") {
      Object.entries(config.params).forEach(([key, value]) => {
        if (Array.isArray(value)) {
          value.forEach((item) => {
            if (typeof item === "object" && item !== null) {
              Object.entries(item).forEach(([itemKey, itemValue]) => {
                url.searchParams.append(`${key}[][${itemKey}]`, itemValue);
              });
            } else {
              url.searchParams.append(`${key}[]`, item);
            }
          });
        } else if (value === null || value === undefined) {
          url.searchParams.append(key, "");
        } else if (typeof value === "object") {
          Object.entries(value).forEach(([nestedKey, nestedValue]) => {
            if (Array.isArray(nestedValue)) {
              nestedValue.forEach((item) => {
                url.searchParams.append(`${key}[${nestedKey}][]`, item);
              });
            } else {
              url.searchParams.append(`${key}[${nestedKey}]`, nestedValue);
            }
          });
        } else {
          url.searchParams.append(key, value);
        }
      });
    }

    const headers = new Headers(this.headers);
    if (config.headers) {
      Object.keys(config.headers).forEach((key) => {
        headers.set(key, config.headers[key]);
      });
    }

    const body =
      config.data !== null && ["POST", "PUT", "PATCH"].includes(method)
        ? headers.get("Content-Type") === "application/json"
          ? JSON.stringify(config.data)
          : config.data
        : undefined;

    const request = new Request(url, {
      method: method,
      headers: headers,
      credentials: "include",
      body: body,
    });

    return request;
  }
}
