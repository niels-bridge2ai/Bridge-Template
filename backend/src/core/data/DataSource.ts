export interface DataSource<T> {
  list(): Promise<T[]>
  get(id: string): Promise<T | null>
}

export interface Identifiable {
  id: string
}
