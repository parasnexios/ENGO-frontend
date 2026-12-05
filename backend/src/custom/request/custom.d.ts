declare namespace ExpressEnvironment {
  export type ICustomRequestObject = {
    request_uuid: string
    roles?: string
    user_id?: number
    email?: string
  }
}

export = ExpressEnvironment
